import { useState } from 'react';
import { LOST_REASONS } from '../../lib/lostReasons';
import { useDisplayCurrency } from '../../context/DisplayCurrencyContext';
import { formatMoney, formatCompactMoney } from '../../lib/currency';
import type { Lead } from '../../types';
import type { FollowUpOutcome, FollowUpOutcomeInput } from '../../services/leadsService';
import { Button, Card, Input, MoneyInput, Select, Textarea } from '../ui';
import { BottomSheet } from '../ui/BottomSheet';

type FollowUpOutcomeSheetProps = {
  lead: Lead;
  onClose: () => void;
  onSave: (input: FollowUpOutcomeInput) => Promise<boolean>;
};

const outcomeOptions: { value: FollowUpOutcome; label: string }[] = [
  { value: 'reached', label: 'Reached – move to Interested' },
  { value: 'no_answer', label: 'No answer' },
  { value: 'call_back_later', label: 'Call back later' },
  { value: 'meeting_booked', label: 'Meeting booked' },
  { value: 'not_interested', label: 'Not interested → Lost' },
  { value: 'sale_made', label: 'Sale made → Won' },
];

const today = () => new Date().toISOString().slice(0, 10);
const tomorrow = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toISOString().slice(0, 10);
};

export function FollowUpOutcomeSheet({ lead, onClose, onSave }: FollowUpOutcomeSheetProps) {
  const { currency, snapshot } = useDisplayCurrency();
  const displayCurrency = snapshot ? currency : 'NGN';
  const [outcome, setOutcome] = useState<FollowUpOutcome>('reached');
  const [nextFollowUpDate, setNextFollowUpDate] = useState(tomorrow());
  const [saleValue, setSaleValue] = useState<number | undefined>();
  const [closedAt, setClosedAt] = useState(today());
  const [lostReason, setLostReason] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const closesLead = outcome === 'not_interested' || outcome === 'sale_made';
  const savingOutcome = async () => {
    setError('');
    if (!closesLead && !nextFollowUpDate) {
      setError('Choose the next follow-up date.');
      return;
    }
    if (outcome === 'sale_made' && (!saleValue || saleValue <= 0 || !closedAt)) {
      setError('Enter a sale value and closing date.');
      return;
    }
    if (outcome === 'not_interested' && !lostReason) {
      setError('Choose a reason for closing this lead.');
      return;
    }
    setSaving(true);
    try {
      const saved = await onSave({
        outcome,
        note,
        nextFollowUpDate: closesLead
          ? undefined
          : new Date(`${nextFollowUpDate}T12:00:00`).toISOString(),
        saleValue,
        closedAt: outcome === 'sale_made' ? closedAt : undefined,
        lostReason: outcome === 'not_interested' ? lostReason : undefined,
      });
      if (!saved) setError('This lead could not be updated. Try again.');
    } catch {
      setError('Could not save the outcome. Try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet title={`Log outcome · ${lead.name}`} onClose={onClose}>
      <div className="followup-outcome-form">
        <Select
          id="followup-outcome"
          name="outcome"
          label="Outcome"
          value={outcome}
          onChange={(event) => setOutcome(event.target.value as FollowUpOutcome)}
        >
          {outcomeOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>

        {outcome === 'sale_made' && (
          <div className="followup-outcome-extra">
            <MoneyInput
              id="followup-sale-value"
              name="saleValue"
              label="Sale value *"
              value={saleValue}
              onValueChange={setSaleValue}
            />
            <Input
              id="followup-closed-date"
              name="closedAt"
              label="Closing date *"
              type="date"
              value={closedAt}
              onChange={(event) => setClosedAt(event.target.value)}
            />
            {saleValue !== undefined && (
              <Card className="followup-sale-preview">
                <span className="muted">Sale value preview</span>
                <strong>{formatMoney(saleValue, displayCurrency, snapshot?.rates)}</strong>
                <small>{formatCompactMoney(saleValue, displayCurrency, snapshot?.rates)}</small>
              </Card>
            )}
          </div>
        )}

        {outcome === 'not_interested' && (
          <Select
            id="followup-lost-reason"
            name="lostReason"
            label="Reason *"
            value={lostReason}
            onChange={(event) => setLostReason(event.target.value)}
          >
            <option value="">Choose a reason</option>
            {LOST_REASONS.map((reason) => (
              <option key={reason}>{reason}</option>
            ))}
          </Select>
        )}

        {!closesLead && (
          <Input
            id="followup-next-date"
            name="nextFollowUpDate"
            label="Next follow-up date *"
            type="date"
            min={today()}
            value={nextFollowUpDate}
            onChange={(event) => setNextFollowUpDate(event.target.value)}
          />
        )}
        <Textarea
          id="followup-outcome-note"
          name="note"
          label="Note (optional)"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={3}
        />
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" loading={saving} onClick={() => void savingOutcome()}>
            Save outcome
          </Button>
        </div>
      </div>
    </BottomSheet>
  );
}
