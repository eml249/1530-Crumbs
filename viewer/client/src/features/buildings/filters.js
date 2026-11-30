import { congestionLabel } from '../../lib/congestion';
// Filters available on the Buildings page. Each entry becomes a row of chips.
// Room filters live in features/rooms/filters.js.
export const buildingFilters = [
  {
    key: 'classification',
    label: 'Type',
    getValue: (b) => b.classification || 'Other',
  },
  {
    key: 'congestionIndex',
    label: 'Congestion',
    getValue: (b) => congestionLabel(b.congestionIndex),
  },
];

export const fixedChipOptions = {
  congestionIndex: ['Low', 'Moderate', 'High'],
};
