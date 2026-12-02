import { Trans } from '@lingui/react/macro';
import { NAME_LENGTH, NUMBER_RANGE } from '@thjalfurinn/contract';

// The form fields of a Player, shared by Create Player and Edit Player. The limits are the
// contract's, which is the check: these only help the Parent.

export const inputClassName = 'rounded-lg bg-sticker-white px-4 py-3 text-print-ink';
export const buttonClassName = 'self-start rounded-full bg-sticker-white px-6 py-3 font-extrabold text-print-ink';

export function NameAndNumberFields({ name, number }: { name?: string; number?: number }) {
  return (
    <>
      <label className="flex flex-col gap-2">
        <span className="font-extrabold">
          <Trans>Name</Trans>
        </span>
        <input
          name="name"
          required
          maxLength={NAME_LENGTH.max}
          autoComplete="off"
          defaultValue={name}
          className={inputClassName}
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className="font-extrabold">
          <Trans>Shirt number</Trans>
        </span>
        <input
          name="number"
          type="number"
          required
          min={NUMBER_RANGE.min}
          max={NUMBER_RANGE.max}
          step={1}
          inputMode="numeric"
          defaultValue={number}
          className={inputClassName}
        />
      </label>
    </>
  );
}

export function PinField({ label }: { label: 'pin' | 'newPin' }) {
  return (
    <label className="flex flex-col gap-2">
      <span className="font-extrabold">
        {label === 'pin' ? <Trans>PIN (4 digits)</Trans> : <Trans>New PIN (4 digits)</Trans>}
      </span>
      <input
        name="pin"
        required
        minLength={4}
        maxLength={4}
        pattern="[0-9]{4}"
        inputMode="numeric"
        autoComplete="off"
        className={inputClassName}
      />
    </label>
  );
}

/** The form's name and shirt number, as the contract takes them. */
export function readNameAndNumber(form: FormData): { name: string; number: number } {
  return { name: String(form.get('name') ?? '').trim(), number: Number(form.get('number')) };
}

export function readPin(form: FormData): string {
  return String(form.get('pin') ?? '');
}
