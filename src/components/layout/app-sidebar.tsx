'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BrandMark } from '@/components/brand-mark';
import { Icons } from '@/components/icons';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar
} from '@/components/ui/sidebar';
import { HOME_PATH } from '@/config/nav-config';
import { useNavGroups } from '@/hooks/use-nav';
import type { NavItem } from '@/types';
import { UserMenu } from './user-menu';

// Nav styling lives here so ui/sidebar.tsx stays identical to upstream. The current page gets a
// filled row and a brand-coloured icon; hover is fainter so it never looks like a second one.
const itemClass =
  'text-sidebar-foreground/80 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground data-active:bg-sidebar-accent data-active:font-semibold data-active:text-sidebar-accent-foreground data-active:hover:bg-sidebar-accent [&>svg]:text-sidebar-foreground/60 data-active:[&>svg]:text-sidebar-primary';
// 4px horizontal padding on the icon rail lets 32px buttons fit the 2.375rem rail
const railPadding = 'group-data-[collapsible=icon]:px-1';

const isCurrent = (pathname: string, url: string) =>
  pathname === url || pathname.startsWith(`${url}/`);

export default function AppSidebar() {
  const pathname = usePathname();
  const groups = useNavGroups();

  return (
    <Sidebar collapsible='icon' variant='inset'>
      <SidebarHeader className={railPadding}>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size='lg' render={<Link href={HOME_PATH} />}>
              <BrandMark />
              <span className='truncate text-base font-semibold'>Mindora Admin</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className='overflow-x-hidden'>
        <nav aria-label='Main'>
          {groups.map((group) => (
            <SidebarGroup key={group.label} className={railPadding}>
              {/* The rail hides labels by pulling them up over the previous group's last item;
                  without pointer-events-none they swallow its clicks */}
              <SidebarGroupLabel className='group-data-[collapsible=icon]:pointer-events-none'>
                {group.label}
              </SidebarGroupLabel>
              <SidebarMenu className='gap-0.5'>
                {group.items.map((item) => (
                  <NavLink key={item.url} item={item} active={isCurrent(pathname, item.url)} />
                ))}
              </SidebarMenu>
            </SidebarGroup>
          ))}
        </nav>
      </SidebarContent>
      <SidebarFooter className={railPadding}>
        <UserMenu />
      </SidebarFooter>
    </Sidebar>
  );
}

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const { setOpenMobile } = useSidebar();
  const Icon = Icons[item.icon];

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        render={<Link href={item.url} aria-current={active ? 'page' : undefined} />}
        tooltip={item.title}
        isActive={active}
        className={itemClass}
        onClick={() => setOpenMobile(false)}
      >
        <Icon />
        <span>{item.title}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
