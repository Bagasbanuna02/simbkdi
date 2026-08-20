import {
  Alert,
  Badge,
  Box,
  Button,
  Grid,
  Group,
  Paper,
  Stack,
  Text,
  ThemeIcon,
  Title,
  useMantineColorScheme,
} from '@mantine/core'
import { createRoute, redirect } from '@tanstack/react-router'
import { FcGoogle } from 'react-icons/fc'
import { TbAlertCircle, TbClock, TbShieldCheck, TbUsers } from 'react-icons/tb'
import { Background3D } from '@/frontend/components/Background3D'
import { ThemeToggle } from '@/frontend/components/ThemeToggle'
import { getDefaultRoute } from '@/frontend/hooks/useAuth'
import { authClient } from '@/lib/auth-client'
import { rootRoute } from './__root'

export const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  validateSearch: (search: Record<string, unknown>): { error?: string } => {
    const error = typeof search.error === 'string' ? search.error : undefined
    return error ? { error } : {}
  },
  beforeLoad: async ({ context }) => {
    try {
      const data = await context.queryClient.ensureQueryData({
        queryKey: ['auth', 'session'],
        queryFn: async () => {
          const session = await authClient.getSession()
          return session.data ? { user: session.data.user } : { user: null }
        },
      })
      if (data?.user) {
        throw redirect({
          to: getDefaultRoute({
            isSuperAdmin: data.user.isSuperAdmin ?? false,
            jabatanId: data.user.jabatanId ?? null,
          }),
        })
      }
    } catch (e) {
      if (e instanceof Error) return
      throw e
    }
  },
  component: LoginPage,
})

function LoginPage() {
  const { error: searchError } = loginRoute.useSearch()
  const { colorScheme } = useMantineColorScheme()

  const handleGoogleLogin = () => {
    authClient.signIn.social({ provider: 'google', callbackURL: '/' })
  }

  return (
    <Background3D>
      <Box
        style={{
          minHeight: '100dvh',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Header with theme toggle */}
        <Box
          px={{ base: 'md', sm: 'xl', lg: '2xl' }}
          py="md"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexShrink: 0,
          }}
        >
          <Title order={3} size="h4" style={{ fontWeight: 700 }}>
            SIBKDI
          </Title>
          <ThemeToggle />
        </Box>

        {/* Main Content: Two Column Layout */}
        <Box
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Grid w="100%" m={0} gutter={0} style={{ maxWidth: 1400 }}>
            {/* Left Section - Information (Hidden on mobile) */}
            <Grid.Col
              span={{ base: 12, md: 7, lg: 8 }}
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
              }}
              p={{ base: 'md', sm: 'xl', lg: '3xl' }}
              visibleFrom="md"
            >
              <Stack gap="xl">
                <Box>
                  <Badge size="lg" variant="light" color="blue" mb="md">
                    Selamat Datang
                  </Badge>
                  <Title order={1} size="h1" fw={800} mb="md">
                    Sistem Informasi BKDI
                  </Title>
                  <Text size="lg" c="dimmed" maw={600}>
                    Kelola data jamaah, kas, dan kegiatan musholla dalam satu platform. Login dengan akun Google Anda
                    untuk melanjutkan.
                  </Text>
                </Box>

                <Stack gap="lg" mt="md">
                  <Group gap="md" wrap="nowrap" align="flex-start">
                    <ThemeIcon size={48} radius="md" variant="light" color="blue">
                      <TbShieldCheck size={28} />
                    </ThemeIcon>
                    <Box>
                      <Text fw={600} size="lg" mb={4}>
                        Keamanan Terjamin
                      </Text>
                      <Text c="dimmed" size="sm">
                        Login aman lewat Google OAuth, tidak ada password yang disimpan
                      </Text>
                    </Box>
                  </Group>

                  <Group gap="md" wrap="nowrap" align="flex-start">
                    <ThemeIcon size={48} radius="md" variant="light" color="green">
                      <TbClock size={28} />
                    </ThemeIcon>
                    <Box>
                      <Text fw={600} size="lg" mb={4}>
                        Akses 24/7
                      </Text>
                      <Text c="dimmed" size="sm">
                        Pantau data musholla kapan saja, di mana saja
                      </Text>
                    </Box>
                  </Group>

                  <Group gap="md" wrap="nowrap" align="flex-start">
                    <ThemeIcon size={48} radius="md" variant="light" color="grape">
                      <TbUsers size={28} />
                    </ThemeIcon>
                    <Box>
                      <Text fw={600} size="lg" mb={4}>
                        Kolaborasi Pengurus
                      </Text>
                      <Text c="dimmed" size="sm">
                        Akses berjenjang berdasarkan jabatan pengurus
                      </Text>
                    </Box>
                  </Group>
                </Stack>
              </Stack>
            </Grid.Col>

            {/* Right Section - Login */}
            <Grid.Col
              span={{ base: 12, md: 5, lg: 4 }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              p={{ base: 'md', sm: 'xl' }}
            >
              <Paper
                p={{ base: 'lg', sm: 'xl' }}
                radius="lg"
                w="100%"
                maw={480}
                withBorder
                bg={colorScheme === 'dark' ? 'dark.6' : 'white'}
              >
                <Stack gap="lg">
                  <Box>
                    <Title order={2} ta="left" mb="xs">
                      Login ke Akun Anda
                    </Title>
                    <Text c="dimmed" size="sm">
                      Gunakan akun Google Anda untuk melanjutkan
                    </Text>
                  </Box>

                  {searchError && (
                    <Alert icon={<TbAlertCircle size={16} />} color="red" variant="light">
                      Login dengan Google gagal, coba lagi.
                    </Alert>
                  )}

                  <Button
                    onClick={handleGoogleLogin}
                    fullWidth
                    size="md"
                    variant="default"
                    leftSection={<FcGoogle size={18} />}
                    type="button"
                  >
                    Login dengan Google
                  </Button>
                </Stack>
              </Paper>
            </Grid.Col>
          </Grid>
        </Box>
      </Box>
    </Background3D>
  )
}
