import { Stack, Text, Title } from '@mantine/core';
import { useMatches, useParams } from 'react-router';
import { isRouteHandle } from '../layout/routeHandle';

export function Component() {
  const handle = useMatches()
    .map((match) => match.handle)
    .filter(isRouteHandle)
    .at(-1);
  const { id } = useParams();

  return (
    <Stack gap="xs">
      <Title order={1}>{handle?.title ?? 'AfyaField'}</Title>
      <Text c="dimmed" size="sm">
        Coming in step {handle?.step ?? '?'}.
      </Text>
      {id ? (
        <Text c="dimmed" size="sm" ff="monospace">
          id: {id}
        </Text>
      ) : null}
    </Stack>
  );
}
