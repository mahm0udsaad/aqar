"use client"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatPrice, assetUrl } from "@/lib/utils"
import { categoryLabel } from "@/lib/listing-options"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Plus, Edit, Star, Eye, Building } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import type { Database } from "@/lib/supabase/types"
import { DeletePropertyButton } from "./delete-property-button"
import { ToggleFeaturedButton } from "./toggle-featured-button"
import { Locale } from "@/lib/i18n/config"
import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { setListingPinned, moveListingPin, clearListingPins } from '@/lib/actions/properties'
import { toast } from 'sonner'
import { ArrowUp, ArrowDown, Pin, PinOff, RotateCcw } from 'lucide-react'

type PropertyWithDetails = Database["public"]["Tables"]["properties"]["Row"] & {
  categories: { id: string; name: string } | null;
  property_images: { id: string; url: string; alt_text: string | null; is_main: boolean; order_index: number | null }[];
};

/** Order cell: pinned listings show their position with up/down; the rest follow upload date. */
function OrderCell({
  property,
  isFirst,
  isLast,
  lng,
  busy,
  run,
}: {
  property: PropertyWithDetails
  isFirst: boolean
  isLast: boolean
  lng: string
  busy: boolean
  run: (fn: () => Promise<{ success: boolean; message: string }>) => void
}) {
  const t = (ar: string, en: string) => (lng === "ar" ? ar : en)
  const rank = (property as any).pin_rank as number | null
  if (rank == null) {
    return (
      <div className="flex flex-col items-start gap-1">
        <span className="text-xs text-muted-foreground">{t("بالتاريخ", "By date")}</span>
        <Button variant="outline" size="sm" className="h-7 px-2 gap-1" disabled={busy} onClick={() => run(() => setListingPinned(property.id, true))}>
          <Pin className="w-3 h-3" />
          {t("تثبيت", "Pin")}
        </Button>
      </div>
    )
  }
  return (
    <div className="flex items-center gap-1">
      <span className="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold">{rank}</span>
      <div className="flex flex-col">
        <Button variant="ghost" size="icon" className="h-5 w-6" disabled={busy || isFirst} aria-label={t("لأعلى", "Move up")} onClick={() => run(() => moveListingPin(property.id, "up"))}>
          <ArrowUp className="w-3 h-3" />
        </Button>
        <Button variant="ghost" size="icon" className="h-5 w-6" disabled={busy || isLast} aria-label={t("لأسفل", "Move down")} onClick={() => run(() => moveListingPin(property.id, "down"))}>
          <ArrowDown className="w-3 h-3" />
        </Button>
      </div>
      <Button variant="ghost" size="icon" className="h-7 w-7" disabled={busy} aria-label={t("إلغاء التثبيت", "Unpin")} title={t("إلغاء التثبيت", "Unpin")} onClick={() => run(() => setListingPinned(property.id, false))}>
        <PinOff className="w-3 h-3" />
      </Button>
    </div>
  )
}

interface PropertiesTableProps {
  properties?: PropertyWithDetails[];
  lng: Locale;
  dict: any;
  searchParams: { search?: string; category?: string; status?: string };
}

export function PropertiesTable({ properties: initialProperties = [], lng, dict, searchParams }: PropertiesTableProps) {
  const [properties, setProperties] = useState<PropertyWithDetails[]>(initialProperties);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const t = (ar: string, en: string) => (lng === "ar" ? ar : en);

  useEffect(() => {
    setProperties(initialProperties);
  }, [initialProperties]);

  const pinned = properties.filter((p) => (p as any).pin_rank != null);

  const run = (fn: () => Promise<{ success: boolean; message: string }>) => {
    startTransition(async () => {
      const res = await fn();
      if (!res.success) toast.error(res.message);
      router.refresh();
    });
  };

  return (
    <Card>
      <CardContent className="p-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b px-4 py-3 text-sm">
          <p className="text-muted-foreground">
            {t(
              "الترتيب على الموقع: العقارات المثبّتة أولاً بالترتيب اللي تختاره، وبعدها الباقي حسب تاريخ الرفع (الأحدث الأول).",
              "Site order: pinned listings first in the order you set, then the rest by upload date (newest first).",
            )}
          </p>
          {pinned.length > 0 && (
            <Button variant="outline" size="sm" className="gap-1 shrink-0" disabled={isPending} onClick={() => run(() => clearListingPins())}>
              <RotateCcw className="w-3 h-3" />
              {t("رجّع الكل للترتيب بالتاريخ", "Reset all to date order")}
            </Button>
          )}
        </div>
        <div className="overflow-x-auto relative">
          {isPending && (
            <div className="absolute top-4 right-4 z-50">
              <div className="bg-background border rounded-lg px-3 py-2 shadow-lg">
                <div className="flex items-center gap-2 text-sm">
                  <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                  {t("جاري تحديث الترتيب...", "Updating order...")}
                </div>
              </div>
            </div>
          )}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-32">{t("الترتيب", "Order")}</TableHead>
                <TableHead>{dict.admin.properties.table.property}</TableHead>
                <TableHead>{dict.admin.properties.table.category}</TableHead>
                <TableHead>{dict.admin.properties.table.price}</TableHead>
                <TableHead>{dict.admin.properties.table.status}</TableHead>
                <TableHead>{dict.admin.properties.table.actions}</TableHead>
              </TableRow>
            </TableHeader>
                <TableBody>
                  {properties && properties.length > 0 ? (
                    (properties || []).map((property) => {
                      const mainImage = property.property_images?.find((img: any) => img.is_main) || property.property_images?.[0]

                      return (
                        <TableRow key={property.id}>
                          <TableCell>
                            <OrderCell
                              property={property}
                              isFirst={(property as any).pin_rank === 1}
                              isLast={(property as any).pin_rank === pinned.length}
                              lng={lng}
                              busy={isPending}
                              run={run}
                            />
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="relative w-12 h-12 rounded-md overflow-hidden">
                                <Image
                                  src={assetUrl(property.thumbnail_url || mainImage?.url || "/placeholder.svg?height=48&width=48")}
                                  alt={(lng === "ar" ? (property as any).title_ar || (property as any).title_en : (property as any).title_en || (property as any).title_ar) || property.title}
                                  fill
                                  className="object-cover"
                                />
                              </div>
                              <div>
                                <p className="font-medium">{(lng === "ar" ? (property as any).title_ar || (property as any).title_en : (property as any).title_en || (property as any).title_ar) || property.title}</p>
                                <p className="text-sm text-muted-foreground">{(lng === "ar" ? (property as any).location_ar || (property as any).location_en : (property as any).location_en || (property as any).location_ar) || property.location}</p>
                                {property.created_at && (
                                  <p className="text-xs text-muted-foreground">
                                    {t("اترفع", "Uploaded")} {new Date(property.created_at).toLocaleDateString(lng === "ar" ? "ar-EG" : "en-GB")}
                                  </p>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">{property.categories ? categoryLabel(property.categories as any, lng) : dict.admin.featured.noCategory}</Badge>
                          </TableCell>
                          <TableCell className="font-medium">{formatPrice(property.price)}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Badge
                                variant="outline"
                                className={
                                  property.status === "active"
                                    ? "text-green-600 border-green-600"
                                    : property.status === "draft"
                                    ? "text-yellow-600 border-yellow-600"
                                    : property.status === "sold"
                                    ? "text-red-600 border-red-600"
                                    : "text-gray-600 border-gray-600"
                                }
                              >
                                {(property.status && (dict.admin.properties.search as any)?.[property.status]) || property.status}
                              </Badge>
                              {property.is_featured && (
                                <Badge className="bg-primary text-primary-foreground">
                                  <Star className="w-3 h-3 mr-1" />
                                  {dict.admin.featured.featured}
                                </Badge>
                              )}
                              {property.is_new && (
                                <Badge variant="outline" className="text-blue-600 border-blue-600">
                                  {dict.admin.featured.new}
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Link href={`/${lng}/properties/${property.id}`} target="_blank">
                                      <Button variant="ghost" size="sm">
                                        <Eye className="w-4 h-4" />
                                      </Button>
                                    </Link>
                                  </TooltipTrigger>
                                  <TooltipContent>{dict.admin.properties.table?.viewProperty || "View Property"}</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Link href={`/${lng}/admin/properties/${property.id}/edit`}>
                                      <Button variant="ghost" size="sm">
                                        <Edit className="w-4 h-4" />
                                      </Button>
                                    </Link>
                                  </TooltipTrigger>
                                  <TooltipContent>{dict.admin.properties.table?.editProperty || "Edit Property"}</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <ToggleFeaturedButton 
                                propertyId={property.id} 
                                isFeatured={property.is_featured || false}
                                dict={dict}
                                onToggled={(newIsFeatured) => {
                                  setProperties(prev => prev.map(p => p.id === property.id ? { ...p, is_featured: newIsFeatured } : p))
                                }}
                              />
                              <DeletePropertyButton propertyId={property.id} dict={dict} />
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-12">
                        <Building className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                        <h3 className="text-lg font-semibold mb-2">{dict.admin.properties.noPropertiesFound}</h3>
                        <p className="text-muted-foreground mb-4">
                          {searchParams.search || searchParams.category || searchParams.status
                            ? dict.admin.properties.noPropertiesMatchFilters
                            : dict.admin.properties.getStarted}
                        </p>
                        <Link href={`/${lng}/admin/properties/new`}>
                          <Button>
                            <Plus className="w-4 h-4 mr-2" />
                            {dict.admin.properties.addProperty}
                          </Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
} 