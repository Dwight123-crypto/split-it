import { useState } from 'react';
import { Pressable, Share, Switch, Text, View } from 'react-native';
import { Body, Button, Card, Chip, ChipRow, Divider, Field, Label, Muted, Screen } from '@/components/ui';
import { formatMoney, parseAmount } from '@/lib/money';
import { useStore } from '@/lib/store';
import { CURRENCIES, useTheme } from '@/lib/theme';

const TIPS = [0, 5, 10, 15, 18, 20];

export default function QuickSplit() {
  const t = useTheme();
  const { currency, setCurrency } = useStore();
  const [bill, setBill] = useState('');
  const [tip, setTip] = useState(10);
  const [customTip, setCustomTip] = useState('');
  const [people, setPeople] = useState(2);
  const [roundUp, setRoundUp] = useState(false);

  const billCents = parseAmount(bill) ?? 0;
  const tipPct = customTip !== '' ? Math.max(0, parseFloat(customTip) || 0) : tip;
  const tipCents = Math.round((billCents * tipPct) / 100);
  const total = billCents + tipCents;
  const exact = people > 0 ? Math.ceil(total / people) : 0;
  const each = roundUp ? Math.ceil(exact / 100) * 100 : exact;
  const collected = each * people;
  const extra = collected - total;
  const fmt = (c: number) => formatMoney(c, currency);

  const share = () =>
    Share.share({
      message: [
        `Bill: ${fmt(billCents)}`,
        `Tip (${tipPct}%): ${fmt(tipCents)}`,
        `Total: ${fmt(total)}`,
        `Split ${people} ways: ${fmt(each)} each`,
        '— sent from Split It',
      ].join('\n'),
    });

  return (
    <Screen>
      <Card>
        <Field label="Bill amount" placeholder="0.00" keyboardType="decimal-pad" value={bill} onChangeText={setBill} autoFocus style={{ fontSize: 28, fontWeight: '700' }} />
        <Label>Currency</Label>
        <ChipRow>
          {CURRENCIES.map((c) => (
            <Chip key={c} label={c} selected={c === currency} onPress={() => setCurrency(c)} />
          ))}
        </ChipRow>
      </Card>

      <Card>
        <Label>Tip</Label>
        <ChipRow>
          {TIPS.map((p) => (
            <Chip
              key={p}
              label={`${p}%`}
              selected={customTip === '' && tip === p}
              onPress={() => {
                setTip(p);
                setCustomTip('');
              }}
            />
          ))}
        </ChipRow>
        <Field label="Custom tip %" placeholder="e.g. 12" keyboardType="decimal-pad" value={customTip} onChangeText={setCustomTip} />
      </Card>

      <Card>
        <Label>People</Label>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Stepper label="−" onPress={() => setPeople((p) => Math.max(1, p - 1))} />
          <Text style={{ color: t.text, fontSize: 36, fontWeight: '800' }} accessibilityLabel={`${people} people`}>
            {people}
          </Text>
          <Stepper label="+" onPress={() => setPeople((p) => Math.min(99, p + 1))} />
        </View>
        <Divider />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Body>Round up each share</Body>
          <Switch value={roundUp} onValueChange={setRoundUp} trackColor={{ true: t.primary }} />
        </View>
      </Card>

      <Card style={{ backgroundColor: t.primarySoft }}>
        <Line label="Bill" value={fmt(billCents)} />
        <Line label={`Tip (${tipPct}%)`} value={fmt(tipCents)} />
        <Line label="Total" value={fmt(total)} bold />
        <Divider />
        <Muted>Each person pays</Muted>
        <Text style={{ color: t.text, fontSize: 40, fontWeight: '800' }}>{fmt(each)}</Text>
        {extra > 0 && total > 0 ? <Muted>Collects {fmt(collected)}, which is {fmt(extra)} extra from rounding.</Muted> : null}
      </Card>

      <Button title="Share result" onPress={share} disabled={total === 0} />
    </Screen>
  );
}

function Stepper({ label, onPress }: { label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label === '+' ? 'Add person' : 'Remove person'}
      onPress={onPress}
      style={({ pressed }) => ({ width: 56, height: 56, borderRadius: 28, backgroundColor: t.primarySoft, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
    >
      <Text style={{ color: t.text, fontSize: 28, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}

function Line({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Body style={bold ? { fontWeight: '700' } : undefined}>{label}</Body>
      <Body style={bold ? { fontWeight: '700' } : undefined}>{value}</Body>
    </View>
  );
}
