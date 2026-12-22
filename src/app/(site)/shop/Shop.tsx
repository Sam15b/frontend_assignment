"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Guitar, Mic, Music } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api, errorMessage } from "@/lib/api";
import { formatDateTime, formatRupees } from "@/lib/format";
import type { Order, Paginated } from "@/lib/types";

const PRODUCTS = [
  { item: "Live Band", amount: 25000, icon: Guitar, text: "A 5-piece band for weddings and parties." },
  { item: "Stand-up Comedian", amount: 15000, icon: Mic, text: "45 minutes of clean comedy." },
  { item: "DJ Night", amount: 10000, icon: Music, text: "Sound system + 4-hour DJ set." },
];

export function Shop() {
  const queryClient = useQueryClient();
  const orders = useQuery({
    queryKey: ["orders"],
    queryFn: () => api<Paginated<Order>>("/shop/orders/"),
  });
  const book = useMutation({
    mutationFn: (product: { item: string; amount: number }) =>
      api<Order>("/shop/orders/", { method: "POST", json: product }),
    onSuccess: (order) => {
      toast.success(`Order #${order.id} placed — confirmation sent 🔔`);
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Book an artist</h1>
        <p className="mt-1 text-sm text-muted">Booking fires the Order placed trigger.</p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-3">
        {PRODUCTS.map(({ item, amount, icon: Icon, text }) => (
          <li key={item}>
            <Card className="flex h-full flex-col p-5">
              <Icon className="h-8 w-8 text-primary" aria-hidden />
              <h2 className="mt-3 font-semibold">{item}</h2>
              <p className="mt-1 flex-1 text-sm text-muted">{text}</p>
              <p className="mt-4 text-lg font-semibold">{formatRupees(amount)}</p>
              <Button
                className="mt-3"
                loading={book.isPending && book.variables?.item === item}
                disabled={book.isPending}
                onClick={() => book.mutate({ item, amount })}
              >
                Book now
              </Button>
            </Card>
          </li>
        ))}
      </ul>
      <section>
        <h2 className="font-semibold">Your orders</h2>
        {orders.data?.results.length ? (
          <ul className="mt-3 divide-y divide-border rounded-xl border border-border bg-card text-sm">
            {orders.data.results.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
                <span className="font-medium">#{order.id}</span>
                <span className="flex-1">{order.item}</span>
                <span>{formatRupees(order.amount)}</span>
                <span className="text-muted">{formatDateTime(order.created_at)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted">{orders.isPending ? "Loading…" : "No orders yet."}</p>
        )}
      </section>
    </div>
  );
}
