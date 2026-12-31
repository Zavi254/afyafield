import type { ClientType } from '@afyafield/shared';
import { createPortal } from 'react-dom';
import { NeutralBadge } from '../../components/NeutralBadge';
import { useHeaderSlot } from '../../layout/headerSlot';
import classes from './VisitContext.module.css';

interface VisitContextProps {
  heading: string;
  name: string;
  type: ClientType;
  timeLabel: string;
}

export function VisitContext({ heading, name, type, timeLabel }: VisitContextProps) {
  const slot = useHeaderSlot();
  if (!slot) return null;

  return createPortal(
    <div className={classes.context}>
      <span className={classes.heading}>{heading}</span>
      <div className={classes.nameRow}>
        <h1 className={classes.name}>{name}</h1>
        <NeutralBadge>{type === 'mother' ? 'Mother' : 'Child'}</NeutralBadge>
      </div>
      <span className={classes.time}>{timeLabel}</span>
    </div>,
    slot,
  );
}
