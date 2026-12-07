import React, { useState } from "react";
import { Plus, X } from "lucide-react";
import { parseSkillTokens } from "../utils/careerFallbacks";

interface InlineSkillsEditorProps {
  idPrefix: string;
  label?: string;
  skills: string[];
  onChange: (nextSkills: string[]) => void;
  helperText?: string;
}

export const InlineSkillsEditor: React.FC<InlineSkillsEditorProps> = ({
  idPrefix,
  label = "Your Existing Skills",
  skills,
  onChange,
  helperText = "Type skills (comma-separated supported, e.g. Python, SQL, Excel).",
}) => {
  const [inputValue, setInputValue] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);

  const handleAdd = (rawValue?: string) => {
    const raw = (rawValue ?? inputValue).trim();
    if (!raw) return;

    const tokens = parseSkillTokens(raw);
    if (tokens.length === 0) {
      setInputError("Each skill name must be 40 characters or fewer.");
      return;
    }

    const merged = [...skills];
    for (const token of tokens) {
      if (merged.length >= 30) {
        setInputError("Maximum of 30 skills supported.");
        break;
      }
      if (!merged.some((s) => s.toLowerCase() === token.toLowerCase())) {
        merged.push(token);
      }
    }

    onChange(merged);
    setInputValue("");
    if (merged.length < 30) {
      setInputError(null);
    }
  };

  const handleRemove = (skillToRemove: string) => {
    onChange(skills.filter((s) => s !== skillToRemove));
    setInputError(null);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={`${idPrefix}-skill-input`}
          className="block text-xs font-semibold text-slate-700"
        >
          {label} ({skills.length})
        </label>
        <span className="text-xs text-slate-500">{helperText}</span>
      </div>

      <div className="flex gap-2">
        <input
          id={`${idPrefix}-skill-input`}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onBlur={() => {
            if (inputValue.trim()) {
              handleAdd(inputValue);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder="Add skills (e.g., Python, SQL, Excel)..."
          maxLength={160}
          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
        />
        <button
          type="button"
          onClick={() => handleAdd()}
          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      </div>

      {inputError && (
        <p role="alert" className="text-xs text-red-600">
          {inputError}
        </p>
      )}

      {skills.length === 0 ? (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          No existing skills added yet. Add at least one skill or run as a complete beginner.
        </p>
      ) : (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {skills.map((skill) => (
            <button
              key={skill}
              type="button"
              onClick={() => handleRemove(skill)}
              title={`Remove ${skill}`}
              className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800 hover:bg-red-50 hover:border-red-200 hover:text-red-800 transition-colors cursor-pointer"
            >
              <span>{skill}</span>
              <X className="w-3 h-3" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
