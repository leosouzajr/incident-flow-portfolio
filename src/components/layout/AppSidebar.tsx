"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Home,
  FileText,
  Users,
  GraduationCap,
  AlertTriangle,
  BookOpen,
  ClipboardList,
  ListTodo,
  ChevronDown,
  FolderOpen,
  type LucideIcon,
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@radix-ui/react-collapsible";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

const menuItems = [
  { title: "Dashboard", href: "/", icon: Home },
  { title: "Ocorrências", href: "/register", icon: FileText },
  { title: "Atividades", href: "/atividades", icon: ListTodo },
];

const cadastrosSubItems = [
  { title: "Alunos", href: "/students" },
  { title: "Turmas", href: "/classes" },
  { title: "Disciplinas", href: "/disciplinas" },
  { title: "Ofertas", href: "/ofertas" },
  { title: "Tipos de ocorrências", href: "/occurrences" },
];

const notasSubItems = [
  { title: "Avaliações", href: "/notas/avaliacoes" },
  { title: "Atitudinal", href: "/notas/atitudinal" },
  { title: "Médias", href: "/notas/medias" },
  { title: "Histórico do Aluno", href: "/notas/historico-aluno" },
];

const menuButtonClass =
  "group h-auto w-full justify-start rounded-xl px-4 py-3.5 text-base font-medium text-sidebar-foreground/70 transition-all hover:bg-sidebar-accent hover:text-sidebar-accent-foreground";

const activeClass =
  "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm shadow-black/20";

interface CollapsibleMenuItemProps {
  icon: LucideIcon;
  title: string;
  iconHref: string;
  subItems: { title: string; href: string }[];
  isAnyActive: boolean;
  sidebarOpen: boolean;
  onNavigate: () => void;
  pathname: string;
}

function CollapsibleMenuItem({
  icon: Icon,
  title,
  iconHref,
  subItems,
  isAnyActive,
  sidebarOpen,
  onNavigate,
  pathname,
}: CollapsibleMenuItemProps) {
  const [isOpen, setIsOpen] = useState(isAnyActive);

  if (!sidebarOpen) {
    return (
      <SidebarMenuItem>
        <SidebarMenuButton
          asChild
          size="lg"
          className={cn(menuButtonClass, "px-0")}
        >
          <NavLink
            href={iconHref}
            className="flex w-full items-center justify-center gap-0 text-inherit transition-colors"
            onClick={onNavigate}
            activeClassName={activeClass}
          >
            <Icon className="h-5 w-5 shrink-0" />
          </NavLink>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  }

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton
            size="lg"
            className={cn(menuButtonClass, isAnyActive && activeClass)}
          >
            <Icon className="h-5 w-5 shrink-0" />
            <span className="flex-1">{title}</span>
            <ChevronDown
              className={cn(
                "h-4 w-4 shrink-0 transition-transform duration-200",
                isOpen && "rotate-180",
              )}
            />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenuSub className="mt-1 gap-0.5">
            {subItems.map((sub) => (
              <SidebarMenuSubItem key={sub.href}>
                <SidebarMenuSubButton
                  asChild
                  size="md"
                  className={cn(
                    "text-sidebar-foreground/70 transition-all hover:bg-sidebar-accent hover:text-sidebar-foreground",
                    pathname.startsWith(sub.href) &&
                      "bg-sidebar-primary text-sidebar-primary-foreground font-semibold shadow-sm shadow-black/20 hover:bg-sidebar-primary hover:text-sidebar-primary-foreground"
                  )}
                >
                  <NavLink href={sub.href} onClick={onNavigate}>
                    {sub.title}
                  </NavLink>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
}

export function AppSidebar() {
  const { open, setOpenMobile, isMobile } = useSidebar();
  const pathname = usePathname();

  const handleNavigate = () => {
    if (isMobile) setOpenMobile(false);
  };

  const isCadastrosActive =
    pathname.startsWith("/students") ||
    pathname.startsWith("/classes") ||
    pathname.startsWith("/disciplinas") ||
    pathname.startsWith("/ofertas") ||
    pathname.startsWith("/occurrences");

  const isNotasActive = pathname.startsWith("/notas");

  return (
    <Sidebar collapsible="icon">
      <SidebarContent className="flex h-full flex-col gap-6 py-6">
        <div className="px-4">
          <div className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-sidebar-border/60">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.svg"
              alt="EduSystem"
              width={36}
              height={27}
              className="shrink-0"
            />
            {open && (
              <span className="text-base font-bold text-sidebar-foreground">
                EduSystem
              </span>
            )}
          </div>
        </div>

        <Separator className="mx-4 bg-sidebar-border/60" />

        <SidebarGroup className="px-3">
          {open && (
            <SidebarGroupLabel className="px-2 text-xs font-semibold uppercase tracking-wide text-sidebar-foreground/60">
              Navegação
            </SidebarGroupLabel>
          )}
          <SidebarGroupContent className="mt-2">
            <SidebarMenu className="gap-2">
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    size="lg"
                    className={cn(menuButtonClass, !open && "px-0")}
                  >
                    <NavLink
                      href={item.href}
                      end={item.href === "/"}
                      className={cn(
                        "flex w-full items-center gap-3 text-inherit transition-colors",
                        !open && "justify-center gap-0",
                      )}
                      onClick={handleNavigate}
                      activeClassName={activeClass}
                    >
                      <item.icon className="h-5 w-5 shrink-0 transition-colors" />
                      {open && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}

              <CollapsibleMenuItem
                icon={FolderOpen}
                title="Cadastros"
                iconHref="/students"
                subItems={cadastrosSubItems}
                isAnyActive={isCadastrosActive}
                sidebarOpen={open}
                onNavigate={handleNavigate}
                pathname={pathname}
              />

              <CollapsibleMenuItem
                icon={ClipboardList}
                title="Notas"
                iconHref="/notas/avaliacoes"
                subItems={notasSubItems}
                isAnyActive={isNotasActive}
                sidebarOpen={open}
                onNavigate={handleNavigate}
                pathname={pathname}
              />
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
