"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Database,
  NotebookPen,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { GlassCard } from "@/components/ui/GlassCard";
import type {
  AdminCleanupScope,
  AdminDashboardData,
} from "@/lib/admin";

type HistoryTab =
  | "mock_orders"
  | "brew_entries"
  | "recommendations"
  | "waitlist";

interface AdminDashboardWorkspaceProps {
  adminUserId: string;
  adminEmail: string;
}

const HISTORY_TABS: readonly {
  id: HistoryTab;
  label: string;
}[] = [
  { id: "mock_orders", label: "Orders" },
  { id: "brew_entries", label: "Brew Journal" },
  { id: "recommendations", label: "AI Picks" },
  { id: "waitlist", label: "Waitlist" },
];

function formatDate(iso: string | null): string {
  if (!iso) return "Pending";
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function AdminDashboardWorkspace({
  adminUserId,
  adminEmail,
}: AdminDashboardWorkspaceProps) {
  const router = useRouter();
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<HistoryTab>("mock_orders");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<{
    label: string;
    scope: AdminCleanupScope;
    olderThanDays: number;
  } | null>(null);
  const [pendingDeleteUser, setPendingDeleteUser] = useState<{
    id: string;
    email: string;
  } | null>(null);
  const [showSelfDelete, setShowSelfDelete] = useState(false);
  const [selfConfirmText, setSelfConfirmText] = useState("");
  const [deletingSelf, setDeletingSelf] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.status === 401 || res.status === 403) {
        router.replace("/");
        return;
      }
      const json = (await res.json()) as {
        data?: AdminDashboardData;
        error?: string;
      };
      if (!res.ok || !json.data) {
        setErrorMessage(json.error ?? "Unable to load dashboard data.");
      } else {
        setDashboard(json.data);
      }
    } catch {
      setErrorMessage("Network error while loading administrator overview.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [router]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await fetch("/api/admin/overview", { cache: "no-store" });
        if (!active) return;
        if (res.status === 401 || res.status === 403) {
          router.replace("/");
          return;
        }
        const json = (await res.json()) as {
          data?: AdminDashboardData;
          error?: string;
        };
        if (!active) return;
        if (!res.ok || !json.data) {
          setErrorMessage(json.error ?? "Unable to load dashboard data.");
        } else {
          setDashboard(json.data);
        }
      } catch {
        if (active) {
          setErrorMessage("Network error while loading administrator overview.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [router]);

  async function refreshDashboard() {
    setRefreshing(true);
    setErrorMessage(null);
    await loadDashboard();
  }

  async function handleDeleteRecord(table: HistoryTab, id: string) {
    setBusyKey(`rec:${id}`);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/admin/cleanup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_record", table, id }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setErrorMessage(json.error ?? "Unable to delete record.");
        return;
      }
      setStatusMessage("Record deleted cleanly.");
      await refreshDashboard();
    } catch {
      setErrorMessage("Network error while deleting record.");
    } finally {
      setBusyKey(null);
    }
  }

  async function executeBulkCleanup(
    scope: AdminCleanupScope,
    olderThanDays: number,
  ) {
    setBusyKey(`bulk:${scope}:${olderThanDays}`);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/admin/cleanup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "clear_history",
          scope,
          olderThanDays,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        deleted?: number;
        error?: string;
      };
      if (!res.ok) {
        setErrorMessage(json.error ?? "Unable to clear records.");
        return;
      }
      const removed = json.deleted ?? 0;
      setStatusMessage(
        `Cleanup complete: removed ${removed} record${removed === 1 ? "" : "s"}.`,
      );
      setPendingConfirm(null);
      await refreshDashboard();
    } catch {
      setErrorMessage("Network error while running cleanup.");
    } finally {
      setBusyKey(null);
    }
  }

  async function executeDeleteUser(targetId: string) {
    setBusyKey(`user:${targetId}`);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const res = await fetch(
        `/api/admin/users/${encodeURIComponent(targetId)}`,
        {
          method: "DELETE",
        },
      );
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setErrorMessage(json.error ?? "Unable to delete user account.");
        return;
      }
      setPendingDeleteUser(null);
      setStatusMessage("User account and all cascaded data deleted.");
      await refreshDashboard();
    } catch {
      setErrorMessage("Network error while deleting user.");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDeleteAdminSelf() {
    if (deletingSelf) return;
    setDeletingSelf(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/admin/self", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: selfConfirmText }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setErrorMessage(json.error ?? "Unable to delete admin account.");
        setDeletingSelf(false);
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setErrorMessage("Network error while deleting admin account.");
      setDeletingSelf(false);
    }
  }

  if (loading && !dashboard) {
    return (
      <GlassCard padding="lg">
        <p className="text-sm text-fg-muted">
          Loading Brewpath Admin Console...
        </p>
      </GlassCard>
    );
  }

  const counts = dashboard?.counts ?? {
    users: 0,
    mock_orders: 0,
    brew_entries: 0,
    recommendations: 0,
    waitlist: 0,
    ai_usage: 0,
    barista_rate_limits: 0,
  };

  const tabCountMap: Record<HistoryTab, number> = {
    mock_orders: dashboard?.orders.length ?? 0,
    brew_entries: dashboard?.brew_entries.length ?? 0,
    recommendations: dashboard?.recommendations.length ?? 0,
    waitlist: dashboard?.waitlist.length ?? 0,
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <section aria-labelledby="admin-heading" className="reveal-up space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <ShieldCheck
                className="h-4 w-4 text-accent-text"
                aria-hidden="true"
              />
              <span className="text-xs font-medium uppercase tracking-widest text-accent-text">
                Single-Admin Control Plane
              </span>
              <Chip variant="accent">Active Admin</Chip>
            </div>
            <h1
              id="admin-heading"
              className="mt-2 font-serif text-3xl font-semibold tracking-tight text-fg sm:text-4xl"
            >
              Admin Console
            </h1>
            <p className="mt-1 truncate text-sm text-fg-muted">
              Signed in as <span className="font-medium text-fg">{adminEmail}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="glass"
              size="sm"
              disabled={refreshing}
              onClick={() => void refreshDashboard()}
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>{refreshing ? "Refreshing..." : "Refresh Data"}</span>
            </Button>
            <Link
              href="/explore"
              className="inline-flex min-h-10 items-center rounded-full border border-border bg-bg-elevated px-4 py-1.5 text-sm font-medium text-fg transition-colors hover:border-accent-border motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Coffee Book
            </Link>
          </div>
        </div>

        {statusMessage && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-2xl border border-accent-border bg-accent-soft px-4 py-3 text-sm font-medium text-accent-text"
          >
            {statusMessage}
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="rounded-2xl border border-danger-border bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
          >
            {errorMessage}
          </div>
        )}
      </section>

      {/* 1. Storage & Activity Overview */}
      <section aria-labelledby="admin-overview-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="admin-overview-heading"
            className="font-serif text-2xl font-semibold text-fg"
          >
            Storage &amp; Activity Overview
          </h2>
          <p className="text-xs text-fg-muted">
            Quota windows: {counts.ai_usage} · Rate buckets:{" "}
            {counts.barista_rate_limits}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[
            {
              label: "Registered Users",
              value: counts.users,
              icon: Users,
            },
            {
              label: "Mock Orders",
              value: counts.mock_orders,
              icon: ReceiptText,
            },
            {
              label: "Brew Entries",
              value: counts.brew_entries,
              icon: NotebookPen,
            },
            {
              label: "AI Recommendations",
              value: counts.recommendations,
              icon: Sparkles,
            },
            {
              label: "Waitlist Rows",
              value: counts.waitlist,
              icon: Database,
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <GlassCard key={stat.label} padding="sm" className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-accent-text">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="font-serif text-2xl font-semibold tabular-nums text-fg">
                    {stat.value}
                  </span>
                </div>
                <p className="text-xs font-medium text-fg-muted">{stat.label}</p>
              </GlassCard>
            );
          })}
        </div>
      </section>

      {/* 2. Past Orders & History Cleanup */}
      <section aria-labelledby="admin-history-heading" className="space-y-4">
        <GlassCard padding="lg" className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2
                id="admin-history-heading"
                className="font-serif text-2xl font-semibold text-fg"
              >
                Past Orders &amp; History Cleanup
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-fg-muted sm:text-sm">
                Inspect stored rows across users and prune old entries to keep
                database usage lean.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="glass"
                size="xs"
                onClick={() =>
                  setPendingConfirm({
                    label: `Clear ${HISTORY_TABS.find((t) => t.id === activeTab)?.label} older than 30 days`,
                    scope: activeTab,
                    olderThanDays: 30,
                  })
                }
              >
                Clear 30d+ Older
              </Button>
              <Button
                type="button"
                variant="glass"
                size="xs"
                onClick={() =>
                  setPendingConfirm({
                    label: `Clear all ${HISTORY_TABS.find((t) => t.id === activeTab)?.label} rows`,
                    scope: activeTab,
                    olderThanDays: 0,
                  })
                }
              >
                Clear Section
              </Button>
              <Button
                type="button"
                variant="glass"
                size="xs"
                onClick={() =>
                  setPendingConfirm({
                    label: "Clear ALL historical records (Orders, Journal, AI Picks, Waitlist)",
                    scope: "all_history",
                    olderThanDays: 0,
                  })
                }
              >
                Clear All History
              </Button>
            </div>
          </div>

          {pendingConfirm && (
            <div
              role="region"
              aria-label="Confirm bulk history cleanup"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger-border bg-danger-soft px-4 py-3"
            >
              <p className="text-xs font-medium text-danger sm:text-sm">
                Confirm: {pendingConfirm.label}? This cannot be undone.
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="glass"
                  size="xs"
                  onClick={() => setPendingConfirm(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="xs"
                  disabled={busyKey !== null}
                  onClick={() =>
                    void executeBulkCleanup(
                      pendingConfirm.scope,
                      pendingConfirm.olderThanDays,
                    )
                  }
                >
                  {busyKey?.startsWith("bulk:") ? "Clearing..." : "Confirm Clear"}
                </Button>
              </div>
            </div>
          )}

          {/* Section Tabs */}
          <div
            role="tablist"
            aria-label="Database record categories"
            className="flex flex-wrap gap-2"
          >
            {HISTORY_TABS.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={
                    selected
                      ? "inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-accent-border bg-accent px-3.5 py-1 text-xs font-medium text-accent-ink shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
                      : "inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-bg-elevated px-3.5 py-1 text-xs font-medium text-fg-muted transition-colors hover:border-accent-border hover:text-fg motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
                  }
                >
                  <span>{tab.label}</span>
                  <span className="opacity-75">({tabCountMap[tab.id]})</span>
                </button>
              );
            })}
          </div>

          {/* Records List */}
          {tabCountMap[activeTab] === 0 ? (
            <p className="rounded-2xl border border-border bg-bg-elevated px-4 py-6 text-center text-sm text-fg-muted">
              No records in this table right now.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {activeTab === "mock_orders" &&
                dashboard?.orders.map((order) => (
                  <li
                    key={order.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-bg-elevated px-4 py-3"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Chip variant="accent" className="font-mono text-xs">
                          {order.order_code}
                        </Chip>
                        <span className="truncate text-sm font-medium text-fg">
                          {order.user_email}
                        </span>
                        <span className="text-xs font-semibold tabular-nums text-fg">
                          ${Number(order.total_amount).toFixed(2)}
                        </span>
                      </div>
                      <p className="text-xs text-fg-muted">
                        {Array.isArray(order.items) ? order.items.length : 0}{" "}
                        line(s) · {order.status} · {formatDate(order.created_at)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="glass"
                      size="xs"
                      disabled={busyKey === `rec:${order.id}`}
                      onClick={() => void handleDeleteRecord("mock_orders", order.id)}
                      aria-label={`Delete order ${order.order_code}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {busyKey === `rec:${order.id}` ? "Deleting..." : "Delete"}
                      </span>
                    </Button>
                  </li>
                ))}

              {activeTab === "brew_entries" &&
                dashboard?.brew_entries.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-bg-elevated px-4 py-3"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-serif text-base font-semibold text-fg">
                          {entry.drink_name}
                        </span>
                        {entry.rating && (
                          <Chip variant="outline">{entry.rating}/5 stars</Chip>
                        )}
                        <span className="truncate text-xs text-fg-muted">
                          {entry.user_email}
                        </span>
                      </div>
                      <p className="line-clamp-1 text-xs text-fg-muted">
                        {entry.notes || "No note"} · {formatDate(entry.created_at)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="glass"
                      size="xs"
                      disabled={busyKey === `rec:${entry.id}`}
                      onClick={() => void handleDeleteRecord("brew_entries", entry.id)}
                      aria-label={`Delete journal entry for ${entry.drink_name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {busyKey === `rec:${entry.id}` ? "Deleting..." : "Delete"}
                      </span>
                    </Button>
                  </li>
                ))}

              {activeTab === "recommendations" &&
                dashboard?.recommendations.map((rec) => (
                  <li
                    key={rec.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-bg-elevated px-4 py-3"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Chip variant="outline" className="uppercase">
                          {rec.source}
                        </Chip>
                        <span className="text-sm font-medium text-fg">
                          {rec.recommended_slug}
                        </span>
                        <span className="truncate text-xs text-fg-muted">
                          {rec.user_email}
                        </span>
                      </div>
                      <p className="line-clamp-1 text-xs text-fg-muted">
                        Mood: {rec.mood || "Default"} · {formatDate(rec.created_at)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="glass"
                      size="xs"
                      disabled={busyKey === `rec:${rec.id}`}
                      onClick={() =>
                        void handleDeleteRecord("recommendations", rec.id)
                      }
                      aria-label={`Delete recommendation ${rec.recommended_slug}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {busyKey === `rec:${rec.id}` ? "Deleting..." : "Delete"}
                      </span>
                    </Button>
                  </li>
                ))}

              {activeTab === "waitlist" &&
                dashboard?.waitlist.map((row) => (
                  <li
                    key={row.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-bg-elevated px-4 py-3"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-fg">
                          {row.name}
                        </span>
                        <span className="truncate text-xs text-fg-muted">
                          {row.email}
                        </span>
                        {row.mood && <Chip variant="outline">{row.mood}</Chip>}
                      </div>
                      <p className="text-xs text-fg-muted">
                        Joined {formatDate(row.created_at)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="glass"
                      size="xs"
                      disabled={busyKey === `rec:${row.id}`}
                      onClick={() => void handleDeleteRecord("waitlist", row.id)}
                      aria-label={`Delete waitlist row for ${row.email}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {busyKey === `rec:${row.id}` ? "Deleting..." : "Delete"}
                      </span>
                    </Button>
                  </li>
                ))}
            </ul>
          )}
        </GlassCard>
      </section>

      {/* 3. Registered Users Management */}
      <section aria-labelledby="admin-users-heading" className="space-y-4">
        <GlassCard padding="lg" className="space-y-4">
          <div>
            <h2
              id="admin-users-heading"
              className="font-serif text-2xl font-semibold text-fg"
            >
              User Management ({dashboard?.users.length ?? 0})
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-fg-muted sm:text-sm">
              Deleting an explorer account cascades all of their orders, brew
              journal entries, AI picks, and usage records automatically.
            </p>
          </div>

          {pendingDeleteUser && (
            <div
              role="region"
              aria-label="Confirm user account deletion"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger-border bg-danger-soft px-4 py-3"
            >
              <p className="text-xs font-medium text-danger sm:text-sm">
                Permanently delete user{" "}
                <span className="font-semibold">{pendingDeleteUser.email}</span>{" "}
                and all of their Brewpath data?
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="glass"
                  size="xs"
                  onClick={() => setPendingDeleteUser(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="xs"
                  disabled={busyKey !== null}
                  onClick={() => void executeDeleteUser(pendingDeleteUser.id)}
                >
                  {busyKey === `user:${pendingDeleteUser.id}`
                    ? "Deleting..."
                    : "Confirm Delete"}
                </Button>
              </div>
            </div>
          )}

          {dashboard?.users.length === 0 ? (
            <p className="rounded-2xl border border-border bg-bg-elevated px-4 py-6 text-center text-sm text-fg-muted">
              No registered users found.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {dashboard?.users.map((u) => {
                const isSelf = u.id === adminUserId || u.is_admin;
                return (
                  <li
                    key={u.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-bg-elevated px-4 py-3"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-semibold text-fg">
                          {u.email || u.id}
                        </span>
                        <Chip variant={isSelf ? "accent" : "outline"}>
                          {isSelf ? "Admin" : "Explorer"}
                        </Chip>
                        <Chip variant="outline">
                          {u.email_confirmed_at ? "Verified" : "Unverified"}
                        </Chip>
                      </div>
                      <p className="text-xs text-fg-muted">
                        {u.name ? `${u.name} · ` : ""}Created{" "}
                        {formatDate(u.created_at)}
                      </p>
                    </div>

                    {isSelf ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-border bg-accent-soft px-3 py-1 text-xs font-medium text-accent-text">
                        <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Active Admin</span>
                      </span>
                    ) : (
                      <Button
                        type="button"
                        variant="glass"
                        size="xs"
                        disabled={busyKey === `user:${u.id}`}
                        onClick={() =>
                          setPendingDeleteUser({
                            id: u.id,
                            email: u.email || u.id,
                          })
                        }
                        aria-label={`Delete user ${u.email}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Delete User</span>
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </GlassCard>
      </section>

      {/* 4. Danger Zone: Delete Admin Account & Re-Open Slot */}
      <section aria-labelledby="admin-danger-heading">
        <GlassCard
          padding="lg"
          className="space-y-4 border-danger-border"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl space-y-1.5">
              <div className="flex items-center gap-2 text-danger">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold uppercase tracking-widest">
                  Danger Zone
                </span>
              </div>
              <h2
                id="admin-danger-heading"
                className="font-serif text-2xl font-semibold text-fg"
              >
                Delete Admin Account
              </h2>
              <p className="text-xs leading-relaxed text-fg-muted sm:text-sm">
                Permanently removes your administrator account and personal
                records, frees the single-admin database slot so a new admin can
                register from the landing page, signs you out, and returns to{" "}
                <span className="font-medium text-fg">/</span>.
              </p>
            </div>

            {!showSelfDelete && (
              <Button
                type="button"
                variant="glass"
                size="sm"
                onClick={() => setShowSelfDelete(true)}
                className="border-danger-border text-danger hover:bg-danger-soft"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Delete Admin Account</span>
              </Button>
            )}
          </div>

          {showSelfDelete && (
            <div className="space-y-3 rounded-2xl border border-danger-border bg-danger-soft p-4">
              <p className="text-xs font-medium leading-relaxed text-danger sm:text-sm">
                Type <span className="font-mono font-bold">DELETE ADMIN</span>{" "}
                below to permanently delete your admin user and re-open the
                single-admin slot.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <input
                  type="text"
                  aria-label="Confirm DELETE ADMIN"
                  value={selfConfirmText}
                  onChange={(e) => setSelfConfirmText(e.target.value)}
                  placeholder="DELETE ADMIN"
                  className="min-h-11 flex-1 rounded-xl border border-danger-border bg-bg px-3.5 py-2 text-sm text-fg placeholder:text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="glass"
                    size="sm"
                    disabled={deletingSelf}
                    onClick={() => {
                      setShowSelfDelete(false);
                      setSelfConfirmText("");
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={
                      deletingSelf || selfConfirmText.trim() !== "DELETE ADMIN"
                    }
                    onClick={() => void handleDeleteAdminSelf()}
                  >
                    {deletingSelf
                      ? "Deleting Admin..."
                      : "Confirm Permanent Delete"}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </GlassCard>
      </section>
    </div>
  );
}
