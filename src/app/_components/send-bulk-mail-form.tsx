"use client";

import { useEmailTemplates } from "@/hooks/useEmailTemplates";
import { useEffect, useState } from "react";
import { FiChevronDown, FiLoader } from "react-icons/fi";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

type Recipient = {
  email: string;
  name?: string;
};

export default function BulkSendEmailForm({
  recipients,
  onClose,
}: {
  recipients: Recipient[];
  onClose: () => void;
}) {
  const { data: templates, isLoading: templatesLoading } = useEmailTemplates();
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [variables, setVariables] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);

  const selectedTemplate = templates?.find((t) => t._id === selectedTemplateId);
  const router = useRouter();

  // Initialize template fields
  useEffect(() => {
    if (selectedTemplate) {
      setVariables(
        selectedTemplate.fields.reduce((acc, field) => {
          acc[field] = variables[field] || "";
          return acc;
        }, {} as Record<string, string>)
      );
    }
  }, [selectedTemplateId]);

  const handleVariableChange = (field: string, value: string) => {
    setVariables((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedTemplateId || recipients.length === 0) {
      toast.error("Please select a template and at least one recipient");
      return;
    }

    // Check required variables
    const missingFields = selectedTemplate?.fields.filter(
      (field) => !variables[field]?.trim()
    );
    if (missingFields && missingFields.length > 0) {
      toast.error(`Please fill in: ${missingFields.join(", ")}`);
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/emails/send-bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: selectedTemplateId,
          recipients: recipients.map((r) => r.email),
          variables,
          sendFollowUp: false, // or true if you support it
        }),
      });

      if (res.ok) {
        toast.success(`Sent bulk email to ${recipients.length} recipients 🚀`);
        onClose();
        router.push("/sent");
      } else {
        toast.error("Failed to send bulk emails");
      }
    } catch (err) {
      console.error(err);
      toast.error("Something went wrong");
    } finally {
      setSending(false);
    }
  };

  if (templatesLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-4 bg-gray-200 rounded w-1/3 mb-1"></div>
        <div className="h-10 bg-gray-200 rounded"></div>
        <div className="h-4 bg-gray-200 rounded w-1/3 mt-6 mb-1"></div>
        <div className="h-10 bg-gray-200 rounded"></div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Recipients Info */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-sm">
        <span className="font-medium">{recipients.length}</span> recipients
        selected:
        <div className="mt-2 flex flex-wrap gap-2">
          {recipients.map((r) => (
            <span
              key={r.email}
              className="px-2 py-1 bg-white border border-gray-200 rounded-md text-gray-700"
            >
              {r.name || r.email}
            </span>
          ))}
        </div>
      </div>

      {/* Template Selection */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-700">
          Select Template <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <select
            value={selectedTemplateId}
            onChange={(e) => setSelectedTemplateId(e.target.value)}
            className="appearance-none block w-full px-4 py-2.5 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
            required
          >
            <option value="">Select a template</option>
            {templates?.map((template) => (
              <option key={template._id} value={template._id}>
                {template.name} ({template.category})
              </option>
            ))}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-gray-500">
            <FiChevronDown />
          </div>
        </div>
      </div>

      {/* Template Variables */}
      {selectedTemplate && (
        <div className="space-y-6 pt-4">
          <div className="border-t border-gray-200 pt-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Personalize Your Message
            </h3>
            <div className="space-y-4">
              {selectedTemplate.fields.map((field) => (
                <div key={field} className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    {field}
                    <span className="text-red-500 ml-1">*</span>
                  </label>
                  <input
                    type="text"
                    value={variables[field] || ""}
                    onChange={(e) =>
                      handleVariableChange(field, e.target.value)
                    }
                    className="block w-full px-4 py-2.5 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                    required
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Preview */}
      {selectedTemplate && (
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
            <h4 className="text-sm font-medium text-gray-700">Email Preview</h4>
          </div>
          <div className="p-4 bg-white">
            <div className="text-sm font-medium text-gray-900 mb-2">
              Subject:{" "}
              {selectedTemplate.subject
                .split("{{")
                .map((part, i) => {
                  const [field] = part.split("}}");
                  return i === 0
                    ? part
                    : (variables[field] || `{{${field}}}`) +
                        part.slice(field.length + 2);
                })
                .join("")}
            </div>
            <div className="text-sm text-gray-600 whitespace-pre-line border-t border-gray-200 pt-2 mt-2">
              {selectedTemplate.body
                .split("{{")
                .map((part, i) => {
                  const [field] = part.split("}}");
                  return i === 0
                    ? part
                    : (variables[field] || `{{${field}}}`) +
                        part.slice(field.length + 2);
                })
                .join("")}
            </div>
          </div>
        </div>
      )}

      {/* Form Actions */}
      <div className="flex justify-end gap-3 pt-6">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={sending}
          className="inline-flex items-center px-6 py-2.5 border border-transparent text-sm font-medium rounded-lg shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {sending ? (
            <>
              <FiLoader className="animate-spin mr-2" />
              Sending...
            </>
          ) : (
            `Send to ${recipients.length} contacts`
          )}
        </button>
      </div>
    </form>
  );
}
