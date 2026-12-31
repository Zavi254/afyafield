import { Link } from 'react-router';
import { Banner } from './Banner';
import { PrimaryButton } from './PrimaryButton';

interface RecordNotFoundProps {
  title: string;
  backTo?: string;
  backLabel?: string;
}

export function RecordNotFound({
  title,
  backTo = '/',
  backLabel = 'Back to households',
}: RecordNotFoundProps) {
  return (
    <>
      <Banner tone="info" title={title}>
        It may have been removed, or it belongs to another health worker.
      </Banner>
      <PrimaryButton component={Link} to={backTo} h={56}>
        {backLabel}
      </PrimaryButton>
    </>
  );
}
