import { Group, Stack, Text, Title } from '@mantine/core';
import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { ActionCard } from '../components/ActionCard';
import { Banner } from '../components/Banner';
import { InteractiveCard } from '../components/InteractiveCard';
import { NeutralBadge } from '../components/NeutralBadge';
import { NumericBadge } from '../components/NumericBadge';
import { PrimaryButton } from '../components/PrimaryButton';
import { SearchBar } from '../components/SearchBar';
import { SecondaryButton } from '../components/SecondaryButton';
import { StatusBadge } from '../components/StatusBadge';
import { LogoutDialog } from '../features/session/LogoutDialog';
import { SyncStatusSheet } from '../features/sync/SyncStatusSheet';
import { useActiveChwId } from '../hooks/useSession';
import { signOut } from '../session/session';
import { activateDemoChw, addDemoHousehold, seedDemoHouseholds, type DemoChw } from './demo';

interface PreviewState {
  online: boolean;
  pending: number;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack gap="sm">
      <Title order={3}>{title}</Title>
      {children}
    </Stack>
  );
}

export function Component() {
  const activeChwId = useActiveChwId();
  const navigate = useNavigate();
  const [query, setQuery] = useState('mary');
  const [sheet, setSheet] = useState<PreviewState | null>(null);
  const [logout, setLogout] = useState<PreviewState | null>(null);

  return (
    <Stack gap="xl" maw={448} mx="auto" p="xl">
      <Title order={1}>Dev tools</Title>
      <Text c="dimmed" size="sm">
        Development only. Synthetic data. Active CHW: {activeChwId ?? 'none'}
      </Text>
      <Group grow>
        <SecondaryButton onClick={() => void navigate('/')}>Open app</SecondaryButton>
        <SecondaryButton tone="subtle" onClick={() => void signOut()}>
          Sign out
        </SecondaryButton>
      </Group>

      <Section title="Demo data">
        {(['a', 'b'] satisfies DemoChw[]).map((which) => (
          <Stack key={which} gap="xs">
            <SecondaryButton onClick={() => void activateDemoChw(which)}>
              Sign in as demo CHW {which.toUpperCase()}
            </SecondaryButton>
            <Group grow>
              <SecondaryButton tone="subtle" onClick={() => void seedDemoHouseholds(which)}>
                Seed 2 households
              </SecondaryButton>
              <SecondaryButton tone="subtle" onClick={() => void addDemoHousehold(which)}>
                Add 1 household
              </SecondaryButton>
            </Group>
          </Stack>
        ))}
      </Section>

      <Section title="Header badges">
        <Group gap="xs">
          <StatusBadge online={false} />
          <StatusBadge online />
          <NumericBadge count={3} />
          <NumericBadge count={0} />
          <NeutralBadge>Mother</NeutralBadge>
          <NeutralBadge>No clients yet</NeutralBadge>
        </Group>
      </Section>

      <Section title="Banners">
        <Banner tone="success">Visit saved on this phone</Banner>
        <Banner tone="error" solid title="Email or password is wrong">
          Check them and try again.
        </Banner>
        <Banner tone="error" title="You have no signal">
          If you log out now you can&apos;t sign back in until you have signal.
        </Banner>
        <Banner tone="error" solid>
          Phone storage is full - This visit was NOT saved. Free up space and tap Save again.
        </Banner>
        <Banner tone="offline" title="Connect once to sign in">
          You need mobile data or Wi-Fi to sign in.
        </Banner>
        <Banner tone="info" title="Syncing isn't switched on yet">
          Your records are saved safely on this phone.
        </Banner>
        <Banner tone="location">Location saved - Accurate to about 12 m</Banner>
        <Banner tone="warning">Location is blocked - You can still save this visit.</Banner>
      </Section>

      <Section title="Buttons">
        <PrimaryButton>Add household</PrimaryButton>
        <PrimaryButton disabled>Save visit (disabled)</PrimaryButton>
        <SecondaryButton>Close</SecondaryButton>
        <SecondaryButton tone="subtle">Clear search</SecondaryButton>
        <SecondaryButton tone="destructive">Log out anyway</SecondaryButton>
      </Section>

      <Section title="Search bar">
        <SearchBar value={query} onChange={setQuery} />
      </Section>

      <Section title="Cards">
        <InteractiveCard title="Grace Wanjiru" subtitle="Karatina" trailing="3 people" to="/" />
        <InteractiveCard
          title="Peter Kamau"
          subtitle="Nyeri Town"
          trailing={<NeutralBadge>No clients yet</NeutralBadge>}
          to="/"
        />
        <ActionCard aria-label="Mary Kamau, mother">
          <Group gap="sm">
            <Text fw={700}>Mary Kamau</Text>
            <NeutralBadge>Mother</NeutralBadge>
          </Group>
          <PrimaryButton h={52}>New visit</PrimaryButton>
        </ActionCard>
      </Section>

      <Section title="Overlays">
        <SecondaryButton onClick={() => setSheet({ online: false, pending: 3 })}>
          Sync sheet: offline, 3 pending
        </SecondaryButton>
        <SecondaryButton onClick={() => setSheet({ online: true, pending: 0 })}>
          Sync sheet: online, 0 pending
        </SecondaryButton>
        <SecondaryButton onClick={() => setLogout({ online: false, pending: 3 })}>
          Logout: offline
        </SecondaryButton>
        <SecondaryButton onClick={() => setLogout({ online: true, pending: 0 })}>
          Logout: online, none pending
        </SecondaryButton>
        <SecondaryButton onClick={() => setLogout({ online: true, pending: 3 })}>
          Logout: online, 3 pending
        </SecondaryButton>
      </Section>

      <SyncStatusSheet
        opened={sheet !== null}
        onClose={() => setSheet(null)}
        online={sheet?.online ?? true}
        pendingCount={sheet?.pending ?? 0}
        lastSyncAt={undefined}
        storageUsedBytes={48 * 1024 * 1024}
      />
      <LogoutDialog
        opened={logout !== null}
        online={logout?.online ?? true}
        pendingCount={logout?.pending ?? 0}
        onStay={() => setLogout(null)}
        onConfirm={() => setLogout(null)}
      />
    </Stack>
  );
}
