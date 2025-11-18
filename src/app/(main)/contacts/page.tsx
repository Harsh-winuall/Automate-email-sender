// app/contacts/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  useContacts,
  useCreateContact,
  useDeleteContact,
  useUpdateContact,
} from "@/hooks/useContact";
import {
  FiPlus,
  FiSearch,
  FiEdit2,
  FiTrash2,
  FiTag,
  FiX,
} from "react-icons/fi";
import ContactForm from "@/components/contact/contact-form";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/dialog";
import BulkSendEmailForm from "@/app/_components/send-bulk-mail-form";

type SelectionMap = Record<string, boolean>;

export default function ContactsPage() {
  const { data: contacts = [], isLoading, refetch } = useContacts();
  const createContact = useCreateContact();
  const updateContact = useUpdateContact();
  const deleteContact = useDeleteContact();

  // UI state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [selection, setSelection] = useState<SelectionMap>({});
  const [isBulkOpen, setIsBulkOpen] = useState(false);

  useEffect(() => {
    // Clear selections when data changes
    setSelection({});
  }, [contacts.length]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    contacts.forEach((c) => c.tags?.forEach((t: string) => set.add(t)));
    return Array.from(set).sort();
  }, [contacts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contacts.filter((c: any) => {
      const matchesSearch =
        !q ||
        c.name?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q) ||
        (c.tags || []).some((t: string) => t.toLowerCase().includes(q));
      const matchesTag = !activeTag || (c.tags || []).includes(activeTag);
      return matchesSearch && matchesTag;
    });
  }, [contacts, search, activeTag]);

  const toggleSelectAll = () => {
    const newMap: SelectionMap = {};
    const allSelected = filtered.every((c) => selection[c._id]);
    if (!allSelected) {
      filtered.forEach((c) => (newMap[c._id] = true));
    }
    setSelection(allSelected ? {} : newMap);
  };

  const selectedIds = Object.entries(selection)
    .filter(([, v]) => v)
    .map(([id]) => id);

  const selectedContacts = contacts.filter((c: any) =>
    selectedIds.includes(c._id)
  );

  const onCreate = async (payload: {
    name: string;
    email: string;
    tags: string[];
  }) => {
    await createContact.mutateAsync(payload);
    setShowForm(false);
    refetch();
  };

  const onUpdate = async (payload: {
    name: string;
    email: string;
    tags: string[];
  }) => {
    if (!editingId) return;
    await updateContact.mutateAsync({ id: editingId, ...payload });
    setEditingId(null);
    setShowForm(false);
    refetch();
  };

  const onDelete = async (id: string) => {
    await deleteContact.mutateAsync(id);
    refetch();
  };

  const onBulkDelete = async () => {
    await Promise.all(selectedIds.map((id) => deleteContact.mutateAsync(id)));
    refetch();
  };

  return (
    <div className="min-h-[calc(100vh-64px)] bg-gradient-to-b from-gray-50 to-white">
      {/* Header */}
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
              Contacts
            </h1>
            <p className="text-gray-600 mt-1">
              Manage recipients, organize by tags, and get ready for bulk
              sending.
            </p>
          </div>
          <button
            onClick={() => {
              setEditingId(null);
              setShowForm(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-white text-sm font-medium shadow hover:bg-indigo-700"
          >
            <FiPlus className="text-base" /> Add Contact
          </button>
        </div>

        {/* Toolbar */}
        <div className="mt-6 flex flex-col md:flex-row gap-3 md:items-center">
          <div className="relative flex-1">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, or tag…"
              className="w-full rounded-xl border border-gray-300 bg-white pl-10 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2">
              <FiTag className="text-gray-400" />
              <span className="text-sm text-gray-600 mr-1">Filter:</span>
            </div>
            <button
              onClick={() => setActiveTag(null)}
              className={`px-3 py-1.5 rounded-full text-xs border ${
                !activeTag
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white text-gray-700 border-gray-300"
              }`}
            >
              All
            </button>
            {allTags.map((t) => (
              <button
                key={t}
                onClick={() => setActiveTag(t === activeTag ? null : t)}
                className={`px-3 py-1.5 rounded-full text-xs border ${
                  activeTag === t
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-white text-gray-700 border-gray-300"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Bulk actions */}
        {selectedIds.length > 0 && (
          <>
            <div className="mt-4 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">
              <p className="text-sm text-rose-800">
                {selectedIds.length} selected
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={onBulkDelete}
                  className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-3 py-2 text-white text-xs hover:bg-rose-700"
                >
                  <FiTrash2 /> Delete Selected
                </button>
                <button
                  onClick={() => setSelection({})}
                  className="inline-flex items-center gap-2 rounded-lg border border-rose-300 px-3 py-2 text-rose-700 text-xs bg-white hover:bg-rose-50"
                >
                  <FiX /> Clear
                </button>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3">
              <Dialog open={isBulkOpen} onOpenChange={setIsBulkOpen}>
                <DialogTrigger>Bulk Send Email</DialogTrigger>
                <DialogContent className="sm:max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Bulk Send Emails</DialogTitle>
                  </DialogHeader>
                  <BulkSendEmailForm
                    recipients={selectedContacts.map((c) => ({
                      email: c.email,
                      name: c.name,
                    }))}
                    onClose={() => setIsBulkOpen(false)}
                  />
                </DialogContent>
              </Dialog>
            </div>
          </>
        )}

        {/* Card/Table */}
        <div className="mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-4 py-5">
                    <input
                      type="checkbox"
                      className="h-4 w-4"
                      onChange={toggleSelectAll}
                      checked={
                        filtered.length > 0 &&
                        filtered.every((c: any) => selection[c._id])
                      }
                    />
                  </th>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Email</th>
                  <th className="px-4 py-3 text-left">Tags</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-10 text-center text-gray-500"
                    >
                      Loading contacts…
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-10 text-center text-gray-500"
                    >
                      {contacts.length === 0
                        ? "No contacts yet. Click “Add Contact” to create your first one."
                        : "No contacts match your search/filter."}
                    </td>
                  </tr>
                ) : (
                  filtered.map((c: any) => (
                    <tr key={c._id} className="border-t last:border-b">
                      <td className="px-4 py-5 align-bottom items-center h-full flex justify-center">
                        <input
                          type="checkbox"
                          className="h-4 w-4"
                          checked={!!selection[c._id]}
                          onChange={(e) =>
                            setSelection((prev) => ({
                              ...prev,
                              [c._id]: e.target.checked,
                            }))
                          }
                        />
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="font-medium text-gray-900">
                          {c.name}
                        </div>
                        <div className="text-xs text-gray-500">
                          Created {new Date(c.createdAt).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <span className="text-gray-800">{c.email}</span>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="flex flex-wrap gap-1.5">
                          {(c.tags || []).map((t: string) => (
                            <span
                              key={t}
                              className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-medium text-indigo-700"
                            >
                              {t}
                            </span>
                          ))}
                          {(c.tags || []).length === 0 && (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 align-top text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => {
                              setEditingId(c._id);
                              setShowForm(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-1.5 text-xs hover:bg-gray-50"
                          >
                            <FiEdit2 /> Edit
                          </button>
                          <button
                            onClick={() => onDelete(c._id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-300 px-3 py-1.5 text-xs text-rose-700 hover:bg-rose-50"
                          >
                            <FiTrash2 /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Dialog */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h3 className="text-lg font-semibold">
                {editingId ? "Edit Contact" : "Add Contact"}
              </h3>
              <button
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                }}
                className="rounded p-2 hover:bg-gray-100"
              >
                <FiX />
              </button>
            </div>
            <div className="px-6 py-5">
              <ContactForm
                contact={
                  editingId
                    ? contacts.find((c: any) => c._id === editingId)
                    : undefined
                }
                onCancel={() => {
                  setShowForm(false);
                  setEditingId(null);
                }}
                onSubmit={editingId ? onUpdate : onCreate}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
