import mongoose, { Schema } from 'mongoose';

const checklistItemSchema = new Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    detail: { type: String, default: '' },
    checked: { type: Boolean, required: true },
  },
  { _id: false }
);

const checklistSubmissionSchema = new Schema(
  {
    submittedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    submittedByName: { type: String, required: true },
    sectionId: { type: String, enum: ['daily', 'weekly', 'monthly'], required: true },
    sectionTitle: { type: String, required: true },
    items: { type: [checklistItemSchema], required: true },
  },
  { collection: 'checklist_submissions', timestamps: true }
);

checklistSubmissionSchema.index({ createdAt: -1 });
checklistSubmissionSchema.index({ sectionId: 1, createdAt: -1 });

export interface ChecklistItemDoc {
  id: string;
  label: string;
  detail: string;
  checked: boolean;
}

export interface ChecklistSubmissionDoc {
  submittedBy: mongoose.Types.ObjectId;
  submittedByName: string;
  sectionId: 'daily' | 'weekly' | 'monthly';
  sectionTitle: string;
  items: ChecklistItemDoc[];
  createdAt: Date;
  updatedAt: Date;
}

export const ChecklistSubmission = mongoose.model<ChecklistSubmissionDoc>(
  'ChecklistSubmission',
  checklistSubmissionSchema
);
