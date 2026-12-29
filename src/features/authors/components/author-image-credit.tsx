import type { Author } from '../api/types';

export function AuthorImageCredit({
  author: { profileImageUrl, imageCredit, imageLicense, imageSourceUrl }
}: {
  author: Author;
}) {
  if (!profileImageUrl || !(imageCredit || imageLicense || imageSourceUrl)) return null;

  return (
    <div className='text-muted-foreground flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs wrap-anywhere'>
      {imageCredit && <span>{imageCredit}</span>}
      {imageLicense === 'CC BY-SA 2.0' ? (
        <a
          href='https://creativecommons.org/licenses/by-sa/2.0/'
          target='_blank'
          rel='noreferrer'
          className='underline underline-offset-2'
        >
          {imageLicense}
        </a>
      ) : (
        imageLicense && <span>{imageLicense}</span>
      )}
      {imageSourceUrl && (
        <a
          href={imageSourceUrl}
          target='_blank'
          rel='noreferrer'
          className='underline underline-offset-2'
        >
          Portrait source
        </a>
      )}
    </div>
  );
}
