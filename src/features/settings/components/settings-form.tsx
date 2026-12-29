'use client';

import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { FormSection } from '@/components/forms/form-section';
import { Icons } from '@/components/icons';
import { MutationError } from '@/components/forms/mutation-error';
import { NotifyFields } from '@/components/forms/notify-fields';
import { UnsavedChangesWarning } from '@/components/unsaved-changes/store';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { CURRENCY_OPTIONS } from '@/lib/money';
import { settingsMutations, settingsQueries } from '../api/queries';
import { settingsSchema, type Settings, type SettingsFormValues } from '../schemas/settings';

const toValues = (settings: Settings): SettingsFormValues => ({
  ...settings,
  invoiceNotify: settings.invoiceNotify ?? { mode: 'PREFERENCES', channels: [] },
  businessAddress: settings.businessAddress ?? ''
});

export function SettingsForm() {
  const queryClient = useQueryClient();
  const { data: settings } = useSuspenseQuery(settingsQueries.current());
  const mutation = useMutation({
    ...settingsMutations.update(),
    onSuccess: (saved) => {
      queryClient.setQueryData(settingsQueries.current().queryKey, saved);
      form.reset(toValues(saved));
      toast.success('Settings saved');
    }
  });
  const form = useAppForm({
    defaultValues: toValues(settings),
    validators: { onSubmit: settingsSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) =>
      mutation.mutateAsync(settingsSchema.parse(value)).catch(() => undefined)
  });

  return (
    <form
      noValidate
      className='flex max-w-2xl flex-col gap-8'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <FormSection title='Your business' description='Shown at the top of every invoice.'>
        <form.AppField
          name='businessName'
          children={(field) => (
            <field.TextField
              label='Name'
              placeholder='e.g. Acme Publishing'
              required
              autoComplete='organization'
            />
          )}
        />
        <form.AppField
          name='billingEmail'
          children={(field) => (
            <field.TextField
              label='Billing email'
              placeholder='billing@company.com'
              icon={Icons.mail}
              required
              type='email'
              autoComplete='off'
              description='Where people write to about an invoice.'
            />
          )}
        />
        <form.AppField
          name='businessAddress'
          children={(field) => (
            <field.TextareaField
              label='Address'
              placeholder='Street, city, postal code and country'
              rows={3}
            />
          )}
        />
      </FormSection>

      <FormSection title='New invoices and plans'>
        <div className='grid gap-5 sm:grid-cols-2'>
          <form.AppField
            name='currency'
            children={(field) => (
              <field.SelectField
                label='Default currency'
                required
                options={CURRENCY_OPTIONS}
                description='New plans are priced in it, and readers use it when a regional price is unavailable. Existing plans and invoices keep theirs.'
              />
            )}
          />
          <form.AppField
            name='paymentTermsDays'
            children={(field) => (
              <field.TextField
                label='Days to pay'
                placeholder='e.g. 30'
                required
                type='number'
                min={0}
                max={90}
                description='Default for invoices without a plan and for automatic renewals.'
              />
            )}
          />
        </div>
        <form.AppField
          name='paymentInstructions'
          children={(field) => (
            <field.TextareaField
              label='Reader payment instructions'
              rows={4}
              maxLength={1000}
              description='Shown on unpaid invoices in the reader app. Include payment methods and what to use as the transfer reference.'
            />
          )}
        />
      </FormSection>

      <FormSection
        title='Invoice delivery'
        description='Applies to invoices and reminders sent from the dashboard, including paid invoices.'
      >
        <NotifyFields form={form} fields='invoiceNotify' label='Tell the user' allowNone />
      </FormSection>

      <FormSection
        title='Automatic invoices'
        description='Choose how to send invoices for subscriptions on automatic billing.'
      >
        <NotifyFields form={form} fields='automaticNotify' label='Tell the user' allowNone />
      </FormSection>

      <MutationError
        error={mutation.error}
        fallback='Couldn’t save. Your changes are still here, so try again.'
      />
      <form.Subscribe selector={(state) => !state.isDefaultValue}>
        {(isDirty) => (
          <div className='border-t pt-6'>
            <UnsavedChangesWarning isDirty={isDirty} />
            <form.AppForm>
              <form.SubmitButton disabled={!isDirty} loadingLabel='Saving'>
                Save changes
              </form.SubmitButton>
            </form.AppForm>
          </div>
        )}
      </form.Subscribe>
    </form>
  );
}
