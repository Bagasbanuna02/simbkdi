import { ActionIcon, Badge, Group, Menu, Table, Text } from '@mantine/core'
import { TbCircleFilled, TbDots, TbLock, TbLockOpen, TbUserOff } from 'react-icons/tb'
import { UserAvatar } from '@/frontend/components/UserAvatar'
import { type AdminUser, type JabatanOption, jabatanBadge } from './shared'

interface UserRowProps {
  u: AdminUser
  isSelf: boolean
  isOnline: boolean
  jabatanOptions: JabatanOption[]
  onAssignJabatan: (id: string, jabatanId: string | null) => void
  onToggleBlock: (id: string, blocked: boolean) => void
}

export function UserRow({ u, isSelf, isOnline, jabatanOptions, onAssignJabatan, onToggleBlock }: UserRowProps) {
  const badge = jabatanBadge(u)

  return (
    <Table.Tr opacity={u.blocked ? 0.5 : 1}>
      <Table.Td>
        <Group gap="sm">
          <div style={{ position: 'relative' }}>
            <UserAvatar user={u} color={badge.color} size="sm" />
            {!u.blocked && (
              <TbCircleFilled
                size={10}
                color={isOnline ? 'var(--mantine-color-green-6)' : 'var(--mantine-color-gray-6)'}
                style={{
                  position: 'absolute',
                  bottom: -1,
                  right: -1,
                  borderRadius: '50%',
                  border: '2px solid var(--mantine-color-body)',
                }}
              />
            )}
          </div>
          <div>
            <Text size="sm" fw={500}>
              {u.name}{' '}
              {isSelf && (
                <Text span c="dimmed" size="xs">
                  (you)
                </Text>
              )}
            </Text>
            <Text size="xs" c="dimmed">
              {u.email}
            </Text>
          </div>
        </Group>
      </Table.Td>
      <Table.Td>
        <Badge color={badge.color} variant="light" size="sm">
          {badge.label}
        </Badge>
      </Table.Td>
      <Table.Td>
        {u.blocked ? (
          <Badge color="red" variant="filled" size="sm">
            Blocked
          </Badge>
        ) : isOnline ? (
          <Badge color="green" variant="filled" size="sm">
            Online
          </Badge>
        ) : (
          <Badge color="gray" variant="light" size="sm">
            Offline
          </Badge>
        )}
      </Table.Td>
      <Table.Td ta="right">
        {!isSelf && !u.isSuperAdmin && (
          <Menu shadow="md" width={220} position="bottom-end">
            <Menu.Target>
              <ActionIcon variant="subtle" color="gray">
                <TbDots size={16} />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Label>Jabatan</Menu.Label>
              {jabatanOptions.length === 0 && (
                <Menu.Item disabled c="dimmed">
                  Belum ada jabatan
                </Menu.Item>
              )}
              {jabatanOptions
                .filter((j) => j.id !== u.jabatanId)
                .map((j) => (
                  <Menu.Item key={j.id} onClick={() => onAssignJabatan(u.id, j.id)}>
                    {j.nama}
                  </Menu.Item>
                ))}
              {u.jabatanId && (
                <Menu.Item leftSection={<TbUserOff size={14} />} onClick={() => onAssignJabatan(u.id, null)}>
                  Unassign Jabatan
                </Menu.Item>
              )}
              <Menu.Divider />
              <Menu.Label>Status</Menu.Label>
              {u.blocked ? (
                <Menu.Item
                  leftSection={<TbLockOpen size={14} />}
                  color="green"
                  onClick={() => onToggleBlock(u.id, false)}
                >
                  Unblock User
                </Menu.Item>
              ) : (
                <Menu.Item leftSection={<TbLock size={14} />} color="red" onClick={() => onToggleBlock(u.id, true)}>
                  Block User
                </Menu.Item>
              )}
            </Menu.Dropdown>
          </Menu>
        )}
      </Table.Td>
    </Table.Tr>
  )
}
