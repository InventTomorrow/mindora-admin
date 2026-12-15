'use client';

import { useDropzone } from 'react-dropzone';
import * as z from 'zod';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { FieldError } from '@/components/ui/field';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { useFieldContext, useFieldInvalid } from '@/lib/form-context';
import { plural } from '@/lib/plural';
import { cn, formatBytes } from '@/lib/utils';
import { FILE_TYPES, getFileProblem, MAX_FILES, RIGHTS_MESSAGE } from '../schemas/import';
import { addUploads, useUploads } from '../store/uploads';

const ACCEPT = Object.fromEntries(
  Object.entries(FILE_TYPES).map(([extension, { mediaType }]) => [mediaType, [`.${extension}`]])
);

const getUsable = (files: File[]) => files.filter((file) => !getFileProblem(file));
const isSameFile = (a: File, b: File) =>
  a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;

const uploadSchema = z.object({
  files: z
    .array(z.instanceof(File))
    .refine((files) => getUsable(files).length > 0, 'Choose at least one book')
    .refine(
      (files) => getUsable(files).length <= MAX_FILES,
      `Upload up to ${MAX_FILES} books at a time. You can add more while these are working.`
    ),
  hasRights: z.boolean().refine(Boolean, RIGHTS_MESSAGE)
});

const EMPTY: z.input<typeof uploadSchema> = { files: [], hasRights: false };

export function UploadDialog() {
  const isOpen = useUploads((state) => state.isChoosing);
  const close = () => useUploads.setState({ isChoosing: false });
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && close()}>
      <DialogContent className='max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>Upload books</DialogTitle>
          <DialogDescription>
            The AI reads each book and drafts its details, summary, visual cards, flashcards and
            quiz. Nothing reaches readers until it’s approved.
          </DialogDescription>
        </DialogHeader>
        <UploadForm onDone={close} />
      </DialogContent>
    </Dialog>
  );
}

function UploadForm({ onDone }: { onDone: () => void }) {
  const form = useAppForm({
    defaultValues: EMPTY,
    validators: { onSubmit: uploadSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) => {
      addUploads(getUsable(value.files));
      onDone();
    }
  });

  return (
    <form
      noValidate
      className='flex min-w-0 flex-col gap-5'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.AppField name='files' children={() => <FilesField />} />
      <form.AppField
        name='hasRights'
        children={(field) => (
          <field.CheckboxField
            label='We have the right to use these books'
            required
            description='You own them, or the publisher allows Mindora to adapt them.'
          />
        )}
      />
      <DialogFooter>
        <Button type='button' variant='outline' onClick={onDone}>
          Cancel
        </Button>
        <form.AppForm>
          <form.Subscribe selector={(state) => getUsable(state.values.files).length}>
            {(count) => (
              <form.SubmitButton>
                {count > 0 ? `Upload ${plural(count, 'book')}` : 'Upload books'}
              </form.SubmitButton>
            )}
          </form.Subscribe>
        </form.AppForm>
      </DialogFooter>
    </form>
  );
}

function FilesField() {
  const field = useFieldContext<File[]>();
  const isInvalid = useFieldInvalid();
  const files = field.state.value;
  const { getRootProps, getInputProps, open, isDragActive } = useDropzone({
    accept: ACCEPT,
    noClick: true,
    noKeyboard: true,
    // Refused files stay in the list with the reason, instead of disappearing
    onDrop: (accepted, refused) => {
      const added = [...accepted, ...refused.map(({ file }) => file)].filter(
        (file) => !files.some((known) => isSameFile(known, file))
      );
      field.handleChange([...files, ...added]);
    }
  });

  return (
    <div className='flex min-w-0 flex-col gap-3'>
      <div
        {...getRootProps({ role: undefined, tabIndex: undefined })}
        className={cn(
          'flex flex-col items-center gap-2 rounded-lg border border-dashed px-4 py-8 text-center transition-colors',
          isDragActive ? 'border-foreground bg-muted' : 'border-input',
          isInvalid && 'border-destructive'
        )}
      >
        <input {...getInputProps({ 'aria-hidden': true })} />
        <p className='font-medium'>{isDragActive ? 'Drop them here' : 'Drag books here'}</p>
        <Button
          type='button'
          variant='outline'
          onClick={open}
          aria-invalid={isInvalid}
          aria-describedby={
            isInvalid ? 'upload-files-hint upload-files-error' : 'upload-files-hint'
          }
        >
          {files.length > 0 ? 'Choose more files' : 'Choose files'}
        </Button>
        <p id='upload-files-hint' className='text-muted-foreground text-sm'>
          PDF, EPUB or text, up to 100 MB each and {MAX_FILES} at a time
        </p>
      </div>
      {isInvalid && <FieldError id='upload-files-error' errors={field.state.meta.errors} />}
      {files.length > 0 && (
        <ul aria-label='Chosen files' className='-mx-1 max-h-56 overflow-y-auto px-1'>
          {files.map((file, i) => {
            const problem = getFileProblem(file);
            return (
              <li
                key={`${file.name}-${file.size}-${file.lastModified}`}
                className='flex items-center gap-3 border-b py-2 last:border-b-0'
              >
                <div className='min-w-0 flex-1'>
                  <p className='truncate font-medium' title={file.name}>
                    {file.name}
                  </p>
                  {problem ? (
                    <p className='text-destructive flex items-center gap-1'>
                      <Icons.alertCircle aria-hidden className='size-4 shrink-0' />
                      {problem}. It won’t be uploaded.
                    </p>
                  ) : (
                    <p className='text-muted-foreground'>{formatBytes(file.size)}</p>
                  )}
                </div>
                <Button
                  type='button'
                  variant='ghost'
                  size='icon'
                  aria-label={`Remove ${file.name}`}
                  onClick={() => field.handleChange(files.filter((_, index) => index !== i))}
                >
                  <Icons.close />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
