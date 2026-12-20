import { useRouter } from 'expo-router';
import { Linking, Pressable, Text, View } from 'react-native';
import { Body, Button, Card, Empty, Muted, Screen, Title } from '@/components/ui';
import { computeBalances, formatMoney, settleUp, totalSpent } from '@/lib/money';
import { useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';

const PRIVACY_POLICY_URL = 'https://dwight123-crypto.github.io/split-it/';

export default function Home() {
  const t = useTheme();
  const router = useRouter();
  const { groups } = useStore();

  return (
    <Screen>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/quick')}
        style={({ pressed }) => ({ backgroundColor: t.primary, borderRadius: 20, padding: 20, gap: 4, opacity: pressed ? 0.85 : 1 })}
      >
        <Text style={{ color: t.onPrimary, fontSize: 20, fontWeight: '800' }}>Quick split</Text>
        <Text style={{ color: t.onPrimary, opacity: 0.85, fontSize: 15 }}>Bill + tip ÷ people, in seconds. No group needed.</Text>
      </Pressable>

      <Title action={<Button small variant="secondary" title="+ New group" onPress={() => router.push('/group/edit')} />}>Groups</Title>

      {groups.length === 0 ? (
        <Empty title="No groups yet" text="Create a group for a trip, a shared house or a night out. Add who paid what, and Split It works out who owes whom." />
      ) : (
        groups.map((g) => {
          const transfers = settleUp(computeBalances(g.members, g.expenses));
          const count = g.expenses.filter((e) => e.kind === 'expense').length;
          return (
            <Pressable key={g.id} onPress={() => router.push({ pathname: '/group/[id]', params: { id: g.id } })}>
              {({ pressed }) => (
                <Card style={{ opacity: pressed ? 0.7 : 1 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Body style={{ fontSize: 17, fontWeight: '700' }}>{g.name}</Body>
                      <Muted>
                        {g.members.length} people · {count} expense{count === 1 ? '' : 's'}
                      </Muted>
                    </View>
                    <Body style={{ fontWeight: '700' }}>{formatMoney(totalSpent(g.expenses), g.currency)}</Body>
                  </View>
                  <Muted style={{ color: transfers.length ? t.negative : t.positive, fontWeight: '600' }}>
                    {count === 0 ? 'No expenses yet' : transfers.length ? `${transfers.length} payment${transfers.length === 1 ? '' : 's'} to settle` : 'All settled up ✓'}
                  </Muted>
                </Card>
              )}
            </Pressable>
          );
        })
      )}

      <Pressable accessibilityRole="link" onPress={() => Linking.openURL(PRIVACY_POLICY_URL)} style={{ alignSelf: 'center', padding: 12, marginTop: 8 }}>
        <Muted style={{ textDecorationLine: 'underline' }}>Privacy policy</Muted>
      </Pressable>
    </Screen>
  );
}
