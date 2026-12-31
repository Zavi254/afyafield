import { Link } from 'react-router';
import { Banner } from '../../components/Banner';
import { PrimaryButton } from '../../components/PrimaryButton';

export function HouseholdNotFound() {
  return (
    <>
      <Banner tone="info" title="This household isn't on this phone">
        It may have been removed, or it belongs to another health worker.
      </Banner>
      <PrimaryButton component={Link} to="/" h={56}>
        Back to households
      </PrimaryButton>
    </>
  );
}
