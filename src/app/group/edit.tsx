import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { Avatar, Body, Button, Card, Chip, ChipRow, Field, Label, Muted, Screen } from '@/components/ui';
import { isMemberUsed, type Group, type Member } from '@/lib/money';
import { newId, useStore } from '@/lib/store';
import { CURRENCIES, useTheme } from '@/lib/theme';

export default function EditGroup() {
  const t = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { getGroup, saveGroup, deleteGroup, currency: lastCurrency, setCurrency: rememberCurrency } = useStore();
  const existing = getGroup(id);

  const [name, setName] = useState(existing?.name ?? '');
  const [currency, setCurrency] = useState(existing?.currency ?? lastCurrency);
  const [members, setMembers] = useState<Member[]>(existing?.members ?? []);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');

  const addMember = () => {
    const n = draft.trim();
    if (!n) return;
    if (members.some((m) => m.name.toLowerCase() === n.toLowerCase())) {
      setError(`"${n}" is already in the group.`);
      return;
    }
    setMembers((ms) => [...ms, { id: newId(), name: n }]);
    setDraft('');
    setError('');
  };

  const removeMember = (m: Member) => {
    if (existing && isMemberUsed(m.id, existing.expenses)) {
      Alert.alert('Can’t remove', `${m.name} is part of an expense in this group. Delete or edit those expenses first.`);
      return;
    }
    setMembers((ms) => ms.filter((x) => x.id !== m.id));
  };

  const save = () => {
    if (!name.trim()) return setError('Give the group a name.');
    if (members.length < 2) return setError('Add at least 2 people.');
    const group: Group = existing
      ? { ...existing, name: name.trim(), currency, members }
      : { id: newId(), name: name.trim(), currency, members, expenses: [], createdAt: 0, updatedAt: 0 };
    saveGroup(group);
    rememberCurrency(currency);
    if (existing) router.back();
    else router.replace({ pathname: '/group/[id]', params: { id: group.id } });
  };

  const remove = () => {
    if (!existing) return;
    Alert.alert('Delete group?', `“${existing.name}” and all its expenses will be permanently deleted.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          router.dismissTo('/');
          deleteGroup(existing.id);
        },
      },
    ]);
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: existing ? 'Edit group' : 'New group' }} />
      <Card>
        <Field label="Group name" placeholder="e.g. Baguio trip, Apartment 4B" value={name} onChangeText={setName} autoFocus={!existing} returnKeyType="next" />
        <Label>Currency</Label>
        <ChipRow>
          {CURRENCIES.map((c) => (
            <Chip key={c} label={c} selected={c === currency} onPress={() => setCurrency(c)} />
          ))}
        </ChipRow>
      </Card>

      <Card>
        <Label>People ({members.length})</Label>
        {members.map((m) => (
          <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar id={m.id} name={m.name} />
            <Body style={{ flex: 1 }}>{m.name}</Body>
            <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${m.name}`} onPress={() => removeMember(m)} hitSlop={12}>
              <Text style={{ color: t.muted, fontSize: 22 }}>×</Text>
            </Pressable>
          </View>
        ))}
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
          <View style={{ flex: 1 }}>
            <Field label="Add person" placeholder="Name" value={draft} onChangeText={setDraft} onSubmitEditing={addMember} returnKeyType="done" submitBehavior="submit" />
          </View>
          <Button title="Add" onPress={addMember} disabled={!draft.trim()} />
        </View>
        {members.length < 2 ? <Muted>Add everyone who shares costs, including yourself.</Muted> : null}
      </Card>

      {error ? <Text style={{ color: t.danger, fontWeight: '600' }}>{error}</Text> : null}
      <Button title={existing ? 'Save changes' : 'Create group'} onPress={save} />
      {existing ? <Button title="Delete group" variant="danger" onPress={remove} /> : null}
    </Screen>
  );
}
