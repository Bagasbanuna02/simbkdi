import { ActionIcon, Badge, Group, Stack, Text, Tooltip } from '@mantine/core'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Background, Controls, type Edge, MarkerType, type Node, ReactFlow, ReactFlowProvider } from '@xyflow/react'
import { useEffect } from 'react'
import { TbRefresh } from 'react-icons/tb'
import { apiFetch } from '@/frontend/lib/apiFetch'
import { LayoutSelector, storageKey, useFlowAutoSave } from '../layout'
import type { SessionData } from '../shared'
import { sessionNodeTypes } from './nodeTypes'

function SessionsFlowInner() {
  const qc = useQueryClient()
  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['admin', 'sessions'],
    queryFn: () => apiFetch<SessionData>('/api/admin/sessions'),
    refetchInterval: 10000,
  })
  const flow = useFlowAutoSave(storageKey('sessions'))

  useEffect(() => {
    if (!data?.sessions) return
    const nodes: Node[] = []
    const edges: Edge[] = []

    const userMap = new Map<string, typeof data.sessions>()
    for (const s of data.sessions) {
      if (!userMap.has(s.userId)) userMap.set(s.userId, [])
      userMap.get(s.userId)!.push(s)
    }

    let userY = 0
    for (const [userId, sessions] of userMap) {
      const first = sessions[0]
      const id = `user_${userId}`
      nodes.push({
        id,
        type: 'sessionUser',
        position: flow.loadPos?.[id] ?? { x: 0, y: userY },
        data: { ...first, sessionCount: sessions.length, isExpired: sessions.every((s) => s.isExpired) },
      })
      userY += 100
    }

    const jabatanGroups = Object.keys(data.summary.byJabatan)
    const jabatanColor = (label: string) =>
      label === 'SUPER_ADMIN' ? 'red' : label === 'Belum ada jabatan' ? 'blue' : 'violet'
    const jabatanRoutes = (label: string) =>
      label === 'SUPER_ADMIN' ? ['/dev', '/dashboard', '/profile'] : ['/dashboard', '/profile']

    jabatanGroups.forEach((label, i) => {
      const id = `jabatan_${label}`
      nodes.push({
        id,
        type: 'roleAccess',
        position: flow.loadPos?.[id] ?? { x: 350, y: i * 150 },
        data: {
          label,
          routes: jabatanRoutes(label),
          color: jabatanColor(label),
          count: data.summary.byJabatan[label] || 0,
        },
      })
    })

    for (const [userId, sessions] of userMap) {
      const first = sessions[0]
      const label = first.userIsSuperAdmin ? 'SUPER_ADMIN' : (first.userJabatan ?? 'Belum ada jabatan')
      edges.push({
        id: `sess_${userId}_${label}`,
        source: `user_${userId}`,
        target: `jabatan_${label}`,
        style: {
          stroke: `var(--mantine-color-${jabatanColor(label)}-4)`,
          strokeWidth: 1.5,
        },
        markerEnd: { type: MarkerType.ArrowClosed, width: 10, height: 10 },
        animated: sessions.some((s) => s.isOnline),
      })
    }

    flow.setNodes(nodes)
    flow.setEdges(edges)
  }, [data, flow.setNodes, flow.setEdges, flow.loadPos])

  if (isLoading)
    return (
      <Stack align="center" justify="center" mih={400}>
        <Text c="dimmed">Loading sessions...</Text>
      </Stack>
    )
  if (!data)
    return (
      <Stack align="center" justify="center" mih={400}>
        <Text c="dimmed">No data</Text>
      </Stack>
    )

  return (
    <>
      <Group px="md" pb="xs" gap="sm">
        <Badge size="sm" color="green" variant="light">
          Active: {data.summary.activeSessions}
        </Badge>
        <Badge size="sm" color="gray" variant="light">
          Expired: {data.summary.expiredSessions}
        </Badge>
        <Badge size="sm" color="teal" variant="light">
          Online: {data.summary.onlineUsers}
        </Badge>
        <Text size="xs" c="dimmed">
          Auto-refresh 10s
        </Text>
        <LayoutSelector layoutKey={storageKey('sessions')} onLayout={flow.relayout} />
        <Tooltip label="Reload">
          <ActionIcon
            variant="subtle"
            size="sm"
            loading={isFetching}
            onClick={() => qc.invalidateQueries({ queryKey: ['admin', 'sessions'] })}
          >
            <TbRefresh size={16} />
          </ActionIcon>
        </Tooltip>
      </Group>
      <div style={{ flex: 1 }}>
        <ReactFlow
          nodes={flow.nodes}
          edges={flow.edges}
          onNodesChange={flow.handleNodesChange}
          onEdgesChange={flow.onEdgesChange}
          onMoveEnd={flow.handleMoveEnd}
          nodeTypes={sessionNodeTypes}
          defaultViewport={flow.savedVp ?? undefined}
          fitView={!flow.savedVp}
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.05}
          maxZoom={5}
          proOptions={{ hideAttribution: true }}
        >
          <Background gap={20} size={1} />
          <Controls />
        </ReactFlow>
      </div>
    </>
  )
}

export function SessionsFlow() {
  return (
    <ReactFlowProvider>
      <SessionsFlowInner />
    </ReactFlowProvider>
  )
}
