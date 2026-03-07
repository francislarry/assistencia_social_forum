import { useAuth } from "@/_core/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { getLoginUrl } from "@/const";
import { useIsMobile } from "@/hooks/useMobile";
import {
  AlertTriangle,
  Building2,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  PanelLeft,
  ShieldCheck,
  Users,
  FileText,
  BarChart2,
  Upload,
  ClipboardList,
  CalendarClock,
  History,
} from "lucide-react";
import { CSSProperties, useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { DashboardLayoutSkeleton } from "./DashboardLayoutSkeleton";
import { Button } from "./ui/button";

const FASSP_LOGO_URL = "https://d2xsxph8kpxj0f.cloudfront.net/310519663387516555/754rPu4kq86mrXeMN5ziGn/fassp-logo-v2_42746978.png";

const menuSections = [
  {
    label: "Parcerias OSC",
    items: [
      { icon: LayoutDashboard, label: "Dashboard", path: "/", adminOnly: false },
      { icon: Building2, label: "Serviços", path: "/servicos", adminOnly: false },
      { icon: AlertTriangle, label: "Alertas de Vencimento", path: "/alertas", adminOnly: false },
      { icon: Users, label: "Gestores", path: "/gestores", adminOnly: false },
      { icon: MessageSquare, label: "Obs. do Mês", path: "/obs-mes", adminOnly: false },
      { icon: FileSpreadsheet, label: "Importar Planilha", path: "/importar", adminOnly: true },
    ],
  },
  {
    label: "Contratos Administrativos",
    items: [
      { icon: BarChart2, label: "Dashboard Contratos", path: "/contratos-dashboard", adminOnly: false },
      { icon: FileText, label: "Contratos", path: "/contratos", adminOnly: false },
      { icon: Upload, label: "Importar Contratos", path: "/importar-contratos", adminOnly: true },
    ],
  },
  {
    label: "Inscrições COMAS",
    items: [
      { icon: BarChart2, label: "Dashboard COMAS", path: "/comas-dashboard", adminOnly: false },
      { icon: ClipboardList, label: "Inscrições", path: "/comas", adminOnly: false },
      { icon: CalendarClock, label: "Manutenções do Ano", path: "/comas-manutencoes", adminOnly: false },
      { icon: Upload, label: "Importar COMAS", path: "/importar-comas", adminOnly: true },
    ],
  },
  {
    label: "Administração",
    items: [
      { icon: ShieldCheck, label: "Usuários", path: "/usuarios", adminOnly: true },
      { icon: History, label: "Histórico de Importações", path: "/historico-importacoes", adminOnly: true },
    ],
  },
];

// Flatten for active detection
const menuItems = menuSections.flatMap(s => s.items);

const SIDEBAR_WIDTH_KEY = "sidebar-width";
const DEFAULT_WIDTH = 260;
const MIN_WIDTH = 200;
const MAX_WIDTH = 380;

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const saved = localStorage.getItem(SIDEBAR_WIDTH_KEY);
    return saved ? parseInt(saved, 10) : DEFAULT_WIDTH;
  });
  const { loading, user } = useAuth();

  useEffect(() => {
    localStorage.setItem(SIDEBAR_WIDTH_KEY, sidebarWidth.toString());
  }, [sidebarWidth]);

  if (loading) return <DashboardLayoutSkeleton />;

  // Acesso público: renderiza o layout normalmente mesmo sem login
  return (
    <SidebarProvider style={{ "--sidebar-width": `${sidebarWidth}px` } as CSSProperties}>
      <DashboardLayoutContent setSidebarWidth={setSidebarWidth}>
        {children}
      </DashboardLayoutContent>
    </SidebarProvider>
  );
}

function DashboardLayoutContent({
  children,
  setSidebarWidth,
}: {
  children: React.ReactNode;
  setSidebarWidth: (w: number) => void;
}) {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();
  const { state, toggleSidebar } = useSidebar();
  const isCollapsed = state === "collapsed";
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();

  const activeMenuItem = menuItems.find(
    (item) => item.path === location || (item.path !== "/" && location.startsWith(item.path))
  );

  useEffect(() => {
    if (isCollapsed) setIsResizing(false);
  }, [isCollapsed]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;
      const left = sidebarRef.current?.getBoundingClientRect().left ?? 0;
      const newWidth = e.clientX - left;
      if (newWidth >= MIN_WIDTH && newWidth <= MAX_WIDTH) setSidebarWidth(newWidth);
    };
    const handleMouseUp = () => {
      setIsResizing(false);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    }
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizing, setSidebarWidth]);

  return (
    <>
      <div className="relative" ref={sidebarRef}>
        <Sidebar collapsible="icon" className="border-r-0" disableTransition={isResizing}>
          <SidebarHeader className="h-16 justify-center border-b border-sidebar-border">
            <div className="flex items-center gap-3 px-2 w-full">
              <button
                onClick={toggleSidebar}
                className="h-8 w-8 flex items-center justify-center hover:bg-sidebar-accent rounded-lg transition-colors shrink-0"
                aria-label="Toggle navigation"
              >
                <PanelLeft className="h-4 w-4 text-sidebar-foreground/60" />
              </button>
              {!isCollapsed && (
                <div className="flex items-center min-w-0 flex-1">
                  <div className="rounded-md overflow-hidden bg-white/10 p-1">
                    <img
                      src={FASSP_LOGO_URL}
                      alt="FAS-SP — Fórum da Assistência Social"
                      style={{ height: "40px", width: "40px", objectFit: "contain" }}
                    />
                  </div>
                  <span className="ml-2 font-semibold text-sm text-sidebar-foreground truncate leading-tight">
                    FAS-SP
                  </span>
                </div>
              )}
              {isCollapsed && (
                <div className="rounded-md overflow-hidden bg-white/10 p-0.5">
                  <img
                    src={FASSP_LOGO_URL}
                    alt="FAS-SP"
                    style={{ height: "28px", width: "28px", objectFit: "contain" }}
                  />
                </div>
              )}
            </div>
          </SidebarHeader>

          <SidebarContent className="gap-0 pt-2 overflow-y-auto">
            {menuSections.map((section) => {
              const visibleItems = section.items.filter(item => !item.adminOnly || user?.role === "admin");
              if (visibleItems.length === 0) return null;
              return (
                <div key={section.label} className="mb-1">
                  {!isCollapsed && (
                    <p className="px-4 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/40">
                      {section.label}
                    </p>
                  )}
                  <SidebarMenu className="px-2 gap-0.5">
                    {visibleItems.map((item) => {
                      const isActive =
                        item.path === "/"
                          ? location === "/"
                          : location === item.path || location.startsWith(item.path + "/");
                      return (
                        <SidebarMenuItem key={item.path}>
                          <SidebarMenuButton
                            isActive={isActive}
                            onClick={() => setLocation(item.path)}
                            tooltip={item.label}
                            className="h-9 transition-all font-normal text-sidebar-foreground/80 data-[active=true]:text-sidebar-foreground data-[active=true]:bg-sidebar-accent"
                          >
                            <item.icon className={`h-4 w-4 shrink-0 ${isActive ? "text-sidebar-primary" : ""}`} />
                            <span className="text-sm">{item.label}</span>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </div>
              );
            })}
          </SidebarContent>

          <SidebarFooter className="p-3 border-t border-sidebar-border">
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-sidebar-accent transition-colors w-full text-left focus:outline-none">
                    <Avatar className="h-8 w-8 shrink-0">
                      <AvatarFallback className="text-xs font-medium bg-sidebar-primary text-sidebar-primary-foreground">
                        {user.name?.charAt(0).toUpperCase() ?? "U"}
                      </AvatarFallback>
                    </Avatar>
                    {!isCollapsed && (
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate text-sidebar-foreground leading-none">
                          {user.name || "Usuário"}
                        </p>
                        <p className="text-xs text-sidebar-foreground/50 truncate mt-1">
                          {user.email || ""}
                        </p>
                      </div>
                    )}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem onClick={logout} className="cursor-pointer text-destructive focus:text-destructive">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Sair</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <button
                onClick={() => { window.location.href = getLoginUrl(); }}
                className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-sidebar-accent transition-colors w-full text-left focus:outline-none"
              >
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarFallback className="text-xs font-medium bg-sidebar-accent text-sidebar-foreground/60">
                    ?
                  </AvatarFallback>
                </Avatar>
                {!isCollapsed && (
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate text-sidebar-foreground/70 leading-none">
                      Entrar no sistema
                    </p>
                    <p className="text-xs text-sidebar-foreground/40 truncate mt-1">
                      Acesso para editar dados
                    </p>
                  </div>
                )}
              </button>
            )}
          </SidebarFooter>
        </Sidebar>

        <div
          className={`absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-primary/30 transition-colors ${isCollapsed ? "hidden" : ""}`}
          onMouseDown={() => { if (!isCollapsed) setIsResizing(true); }}
          style={{ zIndex: 50 }}
        />
      </div>

      <SidebarInset>
        {isMobile && (
          <div className="flex border-b h-14 items-center gap-2 bg-background/95 px-3 backdrop-blur sticky top-0 z-40">
            <SidebarTrigger className="h-9 w-9 rounded-lg" />
            <span className="font-medium text-sm">{activeMenuItem?.label ?? "Menu"}</span>
          </div>
        )}
        <main className="flex-1 overflow-auto">{children}</main>
      </SidebarInset>
    </>
  );
}
