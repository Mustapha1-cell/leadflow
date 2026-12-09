import type { ReactNode } from 'react';
import { Modal } from './Modal';

type BottomSheetProps = { title: string; children: ReactNode; onClose: () => void };

export function BottomSheet(props: BottomSheetProps) {
  return <Modal {...props} className="bottom-sheet" />;
}
