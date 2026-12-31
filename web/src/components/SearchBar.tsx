import { ActionIcon, TextInput } from '@mantine/core';
import { IconSearch, IconX } from '@tabler/icons-react';
import { useRef } from 'react';
import classes from './SearchBar.module.css';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  emphasized?: boolean;
}

export function SearchBar({
  value,
  onChange,
  placeholder = 'Search name or village',
  emphasized = false,
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <form role="search" onSubmit={(event) => event.preventDefault()}>
      <TextInput
        ref={inputRef}
        type="search"
        inputMode="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        leftSection={<IconSearch size={22} aria-hidden />}
        leftSectionPointerEvents="none"
        rightSectionPointerEvents="all"
        rightSection={
          value ? (
            <ActionIcon
              aria-label="Clear search"
              color="gray"
              radius="xl"
              onClick={() => {
                onChange('');
                inputRef.current?.focus();
              }}
            >
              <IconX size={20} aria-hidden />
            </ActionIcon>
          ) : null
        }
        classNames={{
          input: emphasized ? `${classes.input} ${classes.emphasized}` : classes.input,
          section: classes.section,
        }}
      />
    </form>
  );
}
