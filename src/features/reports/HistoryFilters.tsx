import type { Filters } from '../../services/types';
import { MonitorSmartphone, PanelTop } from 'lucide-react';
import { Picker } from '../../components/Picker';

const options = (list: string[]) => list.map((x) => [x, x] as const);
export function HistoryFilters({
  device,
  browser,
  onFilter,
}: {
  device: string;
  browser: string;
  onFilter: (f: Partial<Filters>) => void;
}) {
  return (
    <div className="history-filters">
      <Picker
        value={device}
        label="เลือกอุปกรณ์"
        Icon={MonitorSmartphone}
        onChange={(v) => {
          onFilter({ device: v });
        }}
        options={[['', 'ทุกอุปกรณ์'], ...options(['Desktop', 'Mobile', 'Tablet', 'Other'])]}
      />
      <Picker
        value={browser}
        label="เลือกเบราว์เซอร์"
        Icon={PanelTop}
        onChange={(v) => {
          onFilter({ browser: v });
        }}
        options={[
          ['', 'ทุกเบราว์เซอร์'],
          ...options(['Chrome', 'Safari', 'Edge', 'Firefox', 'Opera', 'Samsung Internet', 'Other']),
        ]}
      />
    </div>
  );
}
