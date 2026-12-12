import type {
  CpSurveyConditionOperator,
  CpSurveyFieldType,
  CpSurveyPageDef,
} from '@/lib/types/cp'

export const SURVEY_FIELD_TYPES: Array<{
  value: CpSurveyFieldType
  label: string
}> = [
  { value: 'text', label: 'Short Text' },
  { value: 'textarea', label: 'Long Text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'select', label: 'Dropdown Select' },
  { value: 'radio', label: 'Multiple Choice (Radio)' },
  { value: 'checkbox', label: 'Checkbox (Multi)' },
]

export const SURVEY_LOGIC_OPERATORS: Array<{
  value: CpSurveyConditionOperator
  label: string
}> = [
  { value: 'EQUALS', label: 'Equals' },
  { value: 'NOT_EQUALS', label: 'Not Equals' },
  { value: 'CONTAINS', label: 'Contains' },
  { value: 'GT', label: 'Greater Than (>)' },
  { value: 'GTE', label: 'Greater or Equal (>=)' },
  { value: 'LT', label: 'Less Than (<)' },
  { value: 'LTE', label: 'Less or Equal (<=)' },
  { value: 'IN', label: 'In List' },
  { value: 'IS_ANSWERED', label: 'Is Answered' },
]

export function createStarterPages(): CpSurveyPageDef[] {
  return [
    {
      id: 'page-1',
      title: 'Step 1 — Tell us about your goals',
      fields: [
        {
          key: 'goal',
          label: 'What best describes what you need?',
          type: 'radio',
          required: true,
          options: ['Full Service Package', 'Consultation Only', 'Just Browsing'],
        },
      ],
    },
  ]
}
