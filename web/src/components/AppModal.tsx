import { Modal } from '@mantine/core';
import type { ReactNode } from 'react';
import { color } from '../theme/tokens';
import classes from './AppModal.module.css';

interface AppModalProps {
  opened: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

export function AppModal({ opened, onClose, title, children }: AppModalProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={title}
      centered
      size={408}
      withCloseButton={false}
      closeOnClickOutside={false}
      radius="lg"
      padding={0}
      overlayProps={{ color: color.onSurface, backgroundOpacity: 0.6, className: classes.overlay }}
      classNames={{
        content: classes.content,
        header: classes.header,
        title: classes.title,
        body: classes.body,
      }}
    >
      {children}
    </Modal>
  );
}
