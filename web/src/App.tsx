import { Badge, Group, Stack, Text, Title } from '@mantine/core';
import { useOnlineStatus } from './hooks/useOnlineStatus';

function App() {
  const isOnline = useOnlineStatus();
  const pendingCount = 0;

  return (
    <Stack p="md" gap="xs">
      <Title order={2}>AfyaField</Title>
      <Group gap="xs">
        <Badge color={isOnline ? 'green' : 'red'}>{isOnline ? 'Online' : 'Offline'}</Badge>
        <Text size="sm" c="dimmed">
          {pendingCount} pending
        </Text>
      </Group>
    </Stack>
  );
}

export default App;
