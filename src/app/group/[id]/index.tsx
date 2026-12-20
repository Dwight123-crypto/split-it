import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Share, Text, View } from 'react-native';
import { Avatar, Body, Button, Card, Divider, Empty, Muted, Row, Screen, Segmented } from '@/components/ui';
import { computeBalances, formatMoney, settleUp, summaryText, totalSpent, type Expense, type Transfer } from '@/lib/money';
import { newId, useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';

type Tab = 'expenses' | 'balances';

export default function GroupDetail() {
  const t = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getGroup, upsertExpense, deleteExpense } = useStore();
  const group = getGroup(id);
  const [tab, setTab] = useState<Tab>('expenses');

  if (!group) {
    return (
      <Screen>
        <Empty title="Group not found" text="It may have been deleted." />
      </Screen>
    );
  }

  const fmt = (c: number) => formatMoney(c, group.currency);
  const name = (mid: string) => group.members.find((m) => m.id === mid)?.name ?? 'Unknown';
  const balances = computeBalances(group.members, group.expenses);
  const transfers = settleUp(balances);
  const sorted = [...group.expenses].sort((a, b) => b.date - a.date);

  const markPaid = (tr: Transfer) =>
    Alert.alert('Record payment?', `${name(tr.from)} paid ${name(tr.to)} ${fmt(tr.amount)}`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Record',
        onPress: () =>
          upsertExpense(group.id, {
            id: newId(),
            kind: 'payment',
            description: 'Payment',
            amount: tr.amount,
            paidBy: tr.from,
            splits: [{ memberId: tr.to, amount: tr.amount }],
            splitMode: 'exact',
            date: 0,
          }),
      },
    ]);

  const openExpense = (e: Expense) => {
    if (e.kind === 'payment') {
      Alert.alert('Payment', `${name(e.paidBy)} paid ${name(e.splits[0]?.memberId)} ${fmt(e.amount)}`, [
        { text: 'Close', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteExpense(group.id, e.id) },
      ]);
    } else {
      router.push({ pathname: '/group/[id]/expense', params: { id: group.id, expenseId: e.id } });
    }
  };

  return (
    <Screen
      footer={
        <>
          <Button title="Share" variant="secondary" onPress={() => Share.share({ message: summaryText(group) })} />
          <Button title="+ Add expense" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/group/[id]/expense', params: { id: group.id } })} />
        </>
      }
    >
      <Stack.Screen
        options={{
          title: group.name,
          headerRight: () => <Button small variant="ghost" title="Edit" onPress={() => router.push({ pathname: '/group/edit', params: { id: group.id } })} />,
        }}
      />

      <Card style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View>
          <Muted>Total spent</Muted>
          <Text style={{ color: t.text, fontSize: 28, fontWeight: '800' }}>{fmt(totalSpent(group.expenses))}</Text>
        </View>
        <View style={{ flexDirection: 'row' }}>
          {group.members.slice(0, 5).map((m, i) => (
            <View key={m.id} style={{ marginLeft: i ? -10 : 0, borderWidth: 2, borderColor: t.card, borderRadius: 20 }}>
              <Avatar id={m.id} name={m.name} size={32} />
            </View>
          ))}
        </View>
      </Card>

      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'expenses', label: 'Expenses' },
          { value: 'balances', label: transfers.length ? `Balances (${transfers.length})` : 'Balances' },
        ]}
      />

      {tab === 'expenses' ? (
        sorted.length === 0 ? (
          <Empty title="No expenses yet" text="Tap “Add expense” to record who paid for what." />
        ) : (
          <Card>
            {sorted.map((e, i) => (
              <View key={e.id} style={{ gap: 12 }}>
                {i > 0 ? <Divider /> : null}
                <Row onPress={() => openExpense(e)}>
                  {e.kind === 'payment' ? (
                    <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: t.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ color: t.text }}>⇄</Text>
                    </View>
                  ) : (
                    <Avatar id={e.paidBy} name={name(e.paidBy)} />
                  )}
                  <View style={{ flex: 1 }}>
                    <Body style={{ fontWeight: '600' }}>{e.kind === 'payment' ? `${name(e.paidBy)} → ${name(e.splits[0]?.memberId)}` : e.description}</Body>
                    <Muted>
                      {e.kind === 'payment' ? 'Payment' : `Paid by ${name(e.paidBy)}`} · {new Date(e.date).toLocaleDateString()}
                    </Muted>
                  </View>
                  <Body style={{ fontWeight: '700', color: e.kind === 'payment' ? t.muted : t.text }}>{fmt(e.amount)}</Body>
                </Row>
              </View>
            ))}
          </Card>
        )
      ) : (
        <>
          <Card>
            {group.members.map((m, i) => {
              const v = balances[m.id] ?? 0;
              return (
                <View key={m.id} style={{ gap: 12 }}>
                  {i > 0 ? <Divider /> : null}
                  <Row>
                    <Avatar id={m.id} name={m.name} />
                    <Body style={{ flex: 1, fontWeight: '600' }}>{m.name}</Body>
                    <Body style={{ fontWeight: '700', color: v > 0 ? t.positive : v < 0 ? t.negative : t.muted }}>
                      {v > 0 ? `gets back ${fmt(v)}` : v < 0 ? `owes ${fmt(-v)}` : 'settled up'}
                    </Body>
                  </Row>
                </View>
              );
            })}
          </Card>

          <Body style={{ fontWeight: '700', fontSize: 18 }}>Settle up</Body>
          {transfers.length === 0 ? (
            <Empty title="All settled up 🎉" text="Nobody owes anybody anything." />
          ) : (
            <Card>
              <Muted>The fewest payments that clear every balance:</Muted>
              {transfers.map((tr) => (
                <View key={`${tr.from}-${tr.to}`} style={{ gap: 12 }}>
                  <Divider />
                  <Row>
                    <View style={{ flex: 1 }}>
                      <Body>
                        <Text style={{ fontWeight: '700' }}>{name(tr.from)}</Text> pays <Text style={{ fontWeight: '700' }}>{name(tr.to)}</Text>
                      </Body>
                      <Body style={{ fontWeight: '800', fontSize: 18 }}>{fmt(tr.amount)}</Body>
                    </View>
                    <Button small variant="secondary" title="Mark paid" onPress={() => markPaid(tr)} />
                  </Row>
                </View>
              ))}
            </Card>
          )}
        </>
      )}
    </Screen>
  );
}
