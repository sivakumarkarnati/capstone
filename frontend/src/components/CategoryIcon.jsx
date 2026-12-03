import {
  BatteryCharging,
  Cpu,
  Laptop,
  Monitor,
  Printer,
  Refrigerator,
  Smartphone,
  Waves,
} from 'lucide-react';

const ICON_MAP = {
  Laptop,
  Smartphone,
  BatteryCharging,
  Monitor,
  Printer,
  Refrigerator,
  WashingMachine: Waves,
  Cpu,
};

export default function CategoryIcon({ name, className = 'h-6 w-6' }) {
  const Icon = ICON_MAP[name] || Cpu;
  return <Icon className={className} />;
}
