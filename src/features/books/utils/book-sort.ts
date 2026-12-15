/** The table calls its search column `name`, as every list does; the API calls it `title`. */
export const toBookSort = (sort: string | undefined) => sort?.replace(/^name\./, 'title.');
