import { AppModal } from './AppModal';
import classes from './DiscardChangesDialog.module.css';
import { PrimaryButton } from './PrimaryButton';
import { SecondaryButton } from './SecondaryButton';

interface DiscardChangesDialogProps {
  opened: boolean;
  onKeepEditing: () => void;
  onDiscard: () => void;
}

export function DiscardChangesDialog({ opened, onKeepEditing, onDiscard }: DiscardChangesDialogProps) {
  return (
    <AppModal opened={opened} onClose={onKeepEditing} title="Discard changes?">
      <p className={classes.text}>What you typed has not been saved on this phone.</p>
      <div className={classes.actions}>
        <PrimaryButton data-autofocus onClick={onKeepEditing}>
          Keep editing
        </PrimaryButton>
        <SecondaryButton tone="destructive" onClick={onDiscard}>
          Discard
        </SecondaryButton>
      </div>
    </AppModal>
  );
}
