'use client';

import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { Fragment, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { ListEmpty } from '@/components/list-empty';
import { Badge } from '@/components/ui/badge';
import { ManageOptionsSheet } from '@/features/managed-options/manage-options-sheet';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getErrorMessage } from '@/lib/api-error';
import { formatMoney } from '@/lib/money';
import { plural } from '@/lib/plural';
import { planMutations, planQueries } from '../api/queries';
import type { Plan } from '../api/types';
import { INTERVAL_LABELS } from '../constants/options';
import { PlanSheet } from './plan-sheet';

/** Open sheet: a plan, or `new`. */
type Editing = Plan | 'new' | null;

const TABS = ['active', 'archived'] as const;
const VISIBILITIES = ['all', 'PUBLIC', 'PRIVATE'] as const;
const VISIBILITY_OPTIONS = [
  { value: 'all', label: 'All visibility' },
  { value: 'PUBLIC', label: 'Public' },
  { value: 'PRIVATE', label: 'Private' }
];

export function PlanList() {
  const { data: plans } = useSuspenseQuery(planQueries.list());
  const [tab, setTab] = useQueryState(
    'tab',
    parseAsStringLiteral(TABS).withDefault('active').withOptions({ history: 'push' })
  );
  const [visibility, setVisibility] = useQueryState(
    'visibility',
    parseAsStringLiteral(VISIBILITIES).withDefault('all')
  );
  const [editing, setEditing] = useState<Editing>(null);
  const visible = plans.filter(
    (plan) => visibility === 'all' || (plan.visibility ?? 'PUBLIC') === visibility
  );
  const active = visible.filter((plan) => plan.status === 'ACTIVE');
  const archived = visible.filter((plan) => plan.status === 'ARCHIVED');

  return (
    <PageContainer
      pageTitle='Plans'
      pageDescription='What people can subscribe to, and what each plan costs.'
      pageHeaderAction={
        <>
          <ManageOptionsSheet
            group='plan-features'
            trigger={<Button variant='outline'>Manage features</Button>}
          />
          <Button onClick={() => setEditing('new')}>
            <Icons.add data-icon='inline-start' /> Add a plan
          </Button>
        </>
      }
    >
      <Tabs value={tab} onValueChange={(value) => void setTab(value)} className='max-w-3xl gap-5'>
        <div className='flex flex-wrap items-center gap-2'>
          <TabsList>
            <TabsTrigger value='active' className='px-3'>
              Active ({active.length})
            </TabsTrigger>
            <TabsTrigger value='archived' className='px-3'>
              Archived ({archived.length})
            </TabsTrigger>
          </TabsList>
          <Select
            items={VISIBILITY_OPTIONS}
            value={visibility}
            onValueChange={(value) => void setVisibility(value)}
          >
            <SelectTrigger aria-label='Filter by visibility'>
              <Icons.eye aria-hidden />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {VISIBILITY_OPTIONS.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        <TabsContent value='active'>
          {active.length > 0 ? (
            <PlanRows plans={active} onEdit={setEditing} />
          ) : (
            <ListEmpty
              icon='pro'
              title='No active plans'
              description={
                visibility === 'all'
                  ? 'Add a plan so users can subscribe.'
                  : 'Try a different visibility filter.'
              }
            />
          )}
        </TabsContent>
        <TabsContent value='archived'>
          {archived.length > 0 ? (
            <PlanRows plans={archived} onEdit={setEditing} />
          ) : (
            <ListEmpty
              icon='archive'
              title='No archived plans'
              description={
                visibility === 'all'
                  ? 'Archived plans appear here.'
                  : 'Try a different visibility filter.'
              }
            />
          )}
        </TabsContent>
      </Tabs>
      <PlanSheet plan={editing} onClose={() => setEditing(null)} />
    </PageContainer>
  );
}

function PlanRows({ plans, onEdit }: { plans: Plan[]; onEdit: (plan: Plan) => void }) {
  return (
    <ul className='divide-y rounded-lg border'>
      {plans.map((plan) => (
        <li key={plan.id} aria-label={plan.name} className='flex items-start gap-4 p-4'>
          <div className='min-w-0 flex-1'>
            <div className='flex flex-wrap items-center gap-2'>
              <h2 className='font-medium'>{plan.name}</h2>
              <Badge variant='outline'>
                {plan.visibility === 'PRIVATE' ? 'Private' : 'Public'}
              </Badge>
            </div>
            {plan.features.length > 0 && (
              <ul aria-label='What’s included' className='mt-1 flex flex-col gap-1 text-sm'>
                {plan.features.map((feature) => (
                  <li key={feature} className='flex gap-2'>
                    <Icons.check aria-hidden className='text-muted-foreground mt-0.5 size-4' />
                    <span className='min-w-0 flex-1'>{feature}</span>
                  </li>
                ))}
              </ul>
            )}
            {plan.prices.length > 0 && <OtherPrices prices={plan.prices} />}
            <p className='text-muted-foreground mt-2 text-sm'>
              {plan.subscriberCount
                ? plural(plan.subscriberCount, 'subscriber')
                : 'No subscribers yet'}
            </p>
          </div>
          <p className='text-right'>
            <span className='block text-lg font-semibold tabular-nums'>
              {formatMoney(plan.price, plan.currency)}
            </span>
            <span className='text-muted-foreground block text-sm'>
              {INTERVAL_LABELS[plan.interval]}
            </span>
          </p>
          <PlanActions plan={plan} onEdit={() => onEdit(plan)} />
        </li>
      ))}
    </ul>
  );
}

/** A bar between each, and a comma for people who hear it. Lines only break after a bar. */
function OtherPrices({ prices }: Pick<Plan, 'prices'>) {
  return (
    <p className='text-muted-foreground mt-2 text-sm tabular-nums'>
      <span className='sr-only'>In other currencies: </span>
      {prices.map(({ currency, price }, i) => (
        <Fragment key={currency}>
          <span className='whitespace-nowrap'>
            {formatMoney(price, currency)}
            {i < prices.length - 1 && (
              <>
                <span className='sr-only'>,</span>
                <span aria-hidden className='mx-1.5'>
                  |
                </span>
              </>
            )}
          </span>{' '}
        </Fragment>
      ))}
    </p>
  );
}

function PlanActions({ plan, onEdit }: { plan: Plan; onEdit: () => void }) {
  const queryClient = useQueryClient();
  const [asking, setAsking] = useState<'archive' | 'delete' | null>(null);
  const isActive = plan.status === 'ACTIVE';
  const isUsed = plan.subscriberCount > 0;
  const callbacks = {
    onError: (error: Error) => {
      setAsking(null);
      toast.error(getErrorMessage(error, `Couldn’t change ${plan.name}. Try again.`));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: planQueries.all() })
  };
  const update = useMutation({
    ...planMutations.update(),
    ...callbacks,
    onSuccess: ({ name, status }) => {
      setAsking(null);
      toast.success(status === 'ACTIVE' ? `${name} is on offer again` : `${name} archived`);
    }
  });
  const remove = useMutation({
    ...planMutations.remove(),
    ...callbacks,
    onSuccess: () => {
      setAsking(null);
      toast.success(`${plan.name} deleted`);
    }
  });
  const archive = () => update.mutate({ id: plan.id, status: 'ARCHIVED' });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant='ghost' size='icon' aria-label={`Actions for ${plan.name}`} />}
        >
          <Icons.ellipsis />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end' className='w-44'>
          {isActive ? (
            <>
              <DropdownMenuItem onClick={onEdit}>
                <Icons.edit /> Edit
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setAsking('archive')}>
                <Icons.archive /> Archive
              </DropdownMenuItem>
            </>
          ) : (
            <DropdownMenuItem onClick={() => update.mutate({ id: plan.id, status: 'ACTIVE' })}>
              <Icons.restore /> Offer again
            </DropdownMenuItem>
          )}
          {/* An archived plan people are still on can't be deleted, and is already archived */}
          {(isActive || !isUsed) && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant='destructive' onClick={() => setAsking('delete')}>
                <Icons.trash /> Delete
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={asking === 'archive'}
        onOpenChange={(open) => !open && setAsking(null)}
        title={`Archive ${plan.name}?`}
        description={
          isUsed
            ? `No one new can subscribe. ${plural(plan.subscriberCount, 'subscriber')} will stay on it and keep paying the same price.`
            : 'No one new can subscribe. You can offer it again at any time.'
        }
        confirmLabel='Archive'
        loading={update.isPending}
        onConfirm={archive}
      />
      {isUsed ? (
        <ConfirmDialog
          open={asking === 'delete'}
          onOpenChange={(open) => !open && setAsking(null)}
          title={`${plan.name} can’t be deleted`}
          description={`It has ${plural(plan.subscriberCount, 'subscriber')}. You can archive it instead: no one new can subscribe, and they keep their plan.`}
          confirmLabel='Archive instead'
          loading={update.isPending}
          onConfirm={archive}
        />
      ) : (
        <ConfirmDialog
          open={asking === 'delete'}
          onOpenChange={(open) => !open && setAsking(null)}
          title={`Delete ${plan.name}?`}
          description='This can’t be undone. Invoices already made for it stay as they are.'
          confirmLabel='Delete plan'
          destructive
          loading={remove.isPending}
          onConfirm={() => remove.mutate(plan.id)}
        />
      )}
    </>
  );
}
