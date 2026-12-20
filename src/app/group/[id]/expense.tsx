import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { Avatar, Body, Button, Card, Chip, ChipRow, Divider, Empty, Field, Label, Muted, Screen, Segmented } from '@/components/ui';
import { centsToInput, formatMoney, parseAmount, splitEqually, type Expense } from '@/lib/money';
import { newId, useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';

type Mode = 'equal' | 'exact';

export default function ExpenseForm() {
  const t = useTheme();
  const router = useRouter();
  const { id, expenseId } = useLocalSearchParams<{ id: string; expenseId?: string }>();
  const { getGroup, upsertExpense, deleteExpense } = useStore();
  const group = getGroup(id);
  const existing = group?.expenses.find((e) => e.id === expenseId);
  const memberIds = group?.members.map((m) => m.id) ?? [];

  const [description, setDescription] = useState(existing?.description ?? '');
  const [amount, setAmount] = useState(existing ? centsToInput(existing.amount) : '');
  const [paidBy, setPaidBy] = useState(existing?.paidBy ?? memberIds[0] ?? '');
  const [mode, setMode] = useState<Mode>(existing?.splitMode ?? 'equal');
  const [included, setIncluded] = useState<string[]>(
    existing ? existing.splits.filter((s) => s.amount > 0).map((s) => s.memberId) : memberIds,
  );
  const [exact, setExact] = useState<Record<string, string>>(() =>
    Object.fromEntries((existing?.splits ?? []).map((s) => [s.memberId, centsToInput(s.amount)])),
  );
  const [error, setError] = useState('');

  if (!group) {
    return (
      <Screen>
        <Empty title="Group not found" text="It may have been deleted." />
      </Screen>
    );
  }

  const fmt = (c: number) => formatMoney(c, group.currency);
  const total = parseAmount(amount) ?? 0;
  const equalShares = splitEqually(total, memberIds.filter((m) => included.includes(m)));
  const exactSum = memberIds.reduce((s, m) => s + (parseAmount(exact[m] ?? '') ?? 0), 0);
  const remaining = total - exactSum;

  const toggle = (mid: string) => setIncluded((xs) => (xs.includes(mid) ? xs.filter((x) => x !== mid) : [...xs, mid]));

  const save = () => {
    if (!description.trim()) return setError('Add a description, e.g. “Dinner”.');
    if (!total) return setError('Enter a valid amount.');
    let splits;
    if (mode === 'equal') {
      if (equalShares.length === 0) return setError('Pick at least one person to split with.');
      splits = equalShares;
    } else {
      if (remaining !== 0) return setError(`The amounts must add up to ${fmt(total)}. ${remaining > 0 ? `${fmt(remaining)} left to assign.` : `${fmt(-remaining)} too much.`}`);
      splits = memberIds.map((m) => ({ memberId: m, amount: parseAmount(exact[m] ?? '') ?? 0 })).filter((s) => s.amount > 0);
    }
    const expense: Expense = {
      id: existing?.id ?? newId(),
      kind: 'expense',
      description: description.trim(),
      amount: total,
      paidBy,
      splits,
      splitMode: mode,
      date: existing?.date ?? 0, // store stamps new expenses
    };
    upsertExpense(group.id, expense);
    router.back();
  };

  const remove = () =>
    Alert.alert('Delete expense?', existing?.description, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteExpense(group.id, existing!.id);
          router.back();
        },
      },
    ]);

  return (
    <Screen>
      <Stack.Screen options={{ title: existing ? 'Edit expense' : 'Add expense' }} />
      <Card>
        <Field label="Description" placeholder="e.g. Dinner, Gas, Airbnb" value={description} onChangeText={setDescription} autoFocus={!existing} />
        <Field label={`Amount (${group.currency})`} placeholder="0.00" keyboardType="decimal-pad" value={amount} onChangeText={setAmount} style={{ fontSize: 24, fontWeight: '700' }} />
      </Card>

      <Card>
        <Label>Paid by</Label>
        <ChipRow>
          {group.members.map((m) => (
            <Chip key={m.id} label={m.name} selected={paidBy === m.id} onPress={() => setPaidBy(m.id)} />
          ))}
        </ChipRow>
      </Card>

      <Card>
        <Label>Split</Label>
        <Segmented<Mode>
          value={mode}
          onChange={setMode}
          options={[
            { value: 'equal', label: 'Equally' },
            { value: 'exact', label: 'Exact amounts' },
          ]}
        />
        {mode === 'equal' ? (
          <>
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
              <Button small variant="ghost" title="All" onPress={() => setIncluded(memberIds)} />
              <Button small variant="ghost" title="None" onPress={() => setIncluded([])} />
            </View>
            {group.members.map((m, i) => {
              const on = included.includes(m.id);
              const share = equalShares.find((s) => s.memberId === m.id)?.amount ?? 0;
              return (
                <View key={m.id} style={{ gap: 12 }}>
                  {i > 0 ? <Divider /> : null}
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    onPress={() => toggle(m.id)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
                  >
                    <View
                      style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: on ? t.primary : t.border, backgroundColor: on ? t.primary : 'transparent', alignItems: 'center', justifyContent: 'center' }}
                    >
                      {on ? <Text style={{ color: t.onPrimary, fontWeight: '800', fontSize: 14 }}>✓</Text> : null}
                    </View>
                    <Avatar id={m.id} name={m.name} size={30} />
                    <Body style={{ flex: 1 }}>{m.name}</Body>
                    <Muted>{on ? fmt(share) : '—'}</Muted>
                  </Pressable>
                </View>
              );
            })}
          </>
        ) : (
          <>
            {group.members.map((m, i) => (
              <View key={m.id} style={{ gap: 12 }}>
                {i > 0 ? <Divider /> : null}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Avatar id={m.id} name={m.name} size={30} />
                  <Body style={{ flex: 1 }}>{m.name}</Body>
                  <TextInput
                    accessibilityLabel={`${m.name}'s share`}
                    placeholder="0.00"
                    placeholderTextColor={t.muted}
                    keyboardType="decimal-pad"
                    value={exact[m.id] ?? ''}
                    onChangeText={(v) => setExact((x) => ({ ...x, [m.id]: v }))}
                    style={{ minWidth: 110, textAlign: 'right', color: t.text, fontSize: 17, backgroundColor: t.bg, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: t.border }}
                  />
                </View>
              </View>
            ))}
            <Muted style={{ color: remaining === 0 ? t.positive : t.negative, fontWeight: '600', textAlign: 'right' }}>
              {remaining === 0 ? 'Adds up ✓' : remaining > 0 ? `${fmt(remaining)} left to assign` : `${fmt(-remaining)} over the total`}
            </Muted>
          </>
        )}
      </Card>

      {error ? <Text style={{ color: t.danger, fontWeight: '600' }}>{error}</Text> : null}
      <Button title={existing ? 'Save changes' : 'Add expense'} onPress={save} />
      {existing ? <Button title="Delete expense" variant="danger" onPress={remove} /> : null}
    </Screen>
  );
}
