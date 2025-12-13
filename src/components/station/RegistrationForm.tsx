"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  Plus,
  Trash2,
  User,
  FileText,
  Send,
  Loader2,
} from "lucide-react";
import {
  NeonCard,
  NeonButton,
  GlitchText,
  Input,
  TextArea,
} from "@/components/ui";
import { TeamMember } from "@/types/database";

interface RegistrationFormProps {
  onSubmit: (data: {
    name: string;
    members: TeamMember[];
    notes: string;
  }) => void;
  loading?: boolean;
  error?: string;
  className?: string;
}

export function RegistrationForm({
  onSubmit,
  loading = false,
  error,
  className,
}: RegistrationFormProps) {
  const [teamName, setTeamName] = React.useState("");
  const [members, setMembers] = React.useState<TeamMember[]>([
    { name: "", role: "" },
  ]);
  const [notes, setNotes] = React.useState("");
  const [formErrors, setFormErrors] = React.useState<Record<string, string>>(
    {}
  );

  const addMember = () => {
    if (members.length < 5) {
      setMembers([...members, { name: "", role: "" }]);
    }
  };

  const removeMember = (index: number) => {
    if (members.length > 1) {
      setMembers(members.filter((_, i) => i !== index));
    }
  };

  const updateMember = (
    index: number,
    field: keyof TeamMember,
    value: string
  ) => {
    const updated = [...members];
    updated[index] = { ...updated[index], [field]: value };
    setMembers(updated);
  };

  const validate = () => {
    const errors: Record<string, string> = {};

    if (!teamName.trim()) {
      errors.teamName = "Team name is required";
    }

    const validMembers = members.filter((m) => m.name.trim());
    if (validMembers.length === 0) {
      errors.members = "At least one member is required";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (validate()) {
      const validMembers = members.filter((m) => m.name.trim());
      onSubmit({
        name: teamName.trim(),
        members: validMembers,
        notes: notes.trim(),
      });
    }
  };

  return (
    <form onSubmit={handleSubmit} className={cn("space-y-6", className)}>
      <div className="text-center mb-8">
        <GlitchText
          text="TEAM REGISTRATION"
          as="h2"
          className="text-2xl md:text-3xl text-neon-cyan mb-2"
        />
        <p className="text-foreground/50 text-sm">
          Register your team to enter the arena
        </p>
      </div>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-lg border border-neon-red/50 bg-neon-red/10 text-neon-red text-sm"
        >
          {error}
        </motion.div>
      )}

      {/* Team Name */}
      <div>
        <Input
          label="Team Name"
          placeholder="Enter your team name"
          value={teamName}
          onChange={(e) => setTeamName(e.target.value)}
          error={formErrors.teamName}
          icon={<Users className="w-4 h-4" />}
          disabled={loading}
        />
      </div>

      {/* Team Members */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-foreground/80">
            Team Members
          </label>
          <NeonButton
            type="button"
            variant="outline"
            size="sm"
            icon={<Plus className="w-3 h-3" />}
            onClick={addMember}
            disabled={members.length >= 5 || loading}
          >
            Add Member
          </NeonButton>
        </div>

        {formErrors.members && (
          <p className="text-xs text-neon-red">{formErrors.members}</p>
        )}

        <AnimatePresence mode="popLayout">
          {members.map((member, index) => (
            <motion.div
              key={index}
              layout
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="flex items-start gap-3 p-4 rounded-lg border border-border bg-background-secondary/30"
            >
              <div className="flex-shrink-0 pt-2">
                <div className="w-8 h-8 rounded-full bg-neon-cyan/10 border border-neon-cyan/30 flex items-center justify-center">
                  <User className="w-4 h-4 text-neon-cyan" />
                </div>
              </div>

              <div className="flex-1 grid md:grid-cols-2 gap-3">
                <Input
                  placeholder="Member name"
                  value={member.name}
                  onChange={(e) => updateMember(index, "name", e.target.value)}
                  disabled={loading}
                />
                <Input
                  placeholder="Role (optional)"
                  value={member.role || ""}
                  onChange={(e) => updateMember(index, "role", e.target.value)}
                  disabled={loading}
                />
              </div>

              {members.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeMember(index)}
                  disabled={loading}
                  className="flex-shrink-0 p-2 rounded hover:bg-neon-red/10 text-foreground/50 hover:text-neon-red transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Notes */}
      <div>
        <TextArea
          label="Notes (optional)"
          placeholder="Any special notes for the admin? (e.g., equipment needs, accessibility requirements)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          disabled={loading}
        />
      </div>

      {/* Submit Button */}
      <NeonButton
        type="submit"
        variant="cyan"
        size="lg"
        loading={loading}
        className="w-full"
        icon={<Send className="w-4 h-4" />}
      >
        {loading ? "Registering..." : "Register Team"}
      </NeonButton>
    </form>
  );
}
