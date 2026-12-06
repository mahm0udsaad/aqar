"use client"

import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Check, GitCompare } from "lucide-react"
import { useComparison, PropertyForComparison } from "@/contexts/comparison-context"

interface PropertyComparisonButtonProps {
  property: {
    id: string
    title: string
    price: number
    location: string
    area: string
    bedrooms: number
    bathrooms: number
    size: number
    property_type: "sale" | "rent"
    thumbnail_url?: string
    property_images?: { url: string; alt_text?: string }[] // Add this field
    location_iframe_url?: string // Add this field
  }
  size?: "sm" | "lg" | "default"
  lng: string
}

export function PropertyComparisonButton({ property, size = "sm", lng }: PropertyComparisonButtonProps) {
  const { addToComparison, removeFromComparison, isInComparison, count, canAddMore } = useComparison()

  const isAdded = isInComparison(property.id)

  const handleToggle = () => {
    const comparisonProperty: PropertyForComparison = {
      id: property.id,
      title: property.title,
      price: property.price,
      location: property.location,
      area: property.area,
      bedrooms: property.bedrooms,
      bathrooms: property.bathrooms,
      size: property.size,
      property_type: property.property_type,
      thumbnail_url: property.thumbnail_url,
      property_images: property.property_images, // Pass the property_images
      location_iframe_url: property.location_iframe_url // Pass the location_iframe_url
    }

    if (isAdded) {
      removeFromComparison(property.id)
    } else {
      addToComparison(comparisonProperty)
    }
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size={size}
            onClick={handleToggle}
            disabled={!isAdded && !canAddMore}
            aria-pressed={isAdded}
            className={`w-full gap-2 font-medium transition-all ${
              isAdded
                ? "border-blue-600 bg-blue-50 text-blue-700 hover:bg-blue-100 hover:text-blue-800"
                : "border-blue-200 text-blue-700 hover:bg-blue-50 hover:border-blue-400 hover:text-blue-800"
            }`}
          >
            {isAdded ? <Check className="w-4 h-4" /> : <GitCompare className="w-4 h-4" />}
            {isAdded
              ? lng === "ar" ? `مضاف للمقارنة (${count})` : `Added to compare (${count})`
              : lng === "ar" ? "قارن مع عقارات تانية" : "Compare with others"}
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          {isAdded
            ? lng === "ar" ? "اضغط تاني لإزالته من المقارنة" : "Click again to remove it from the comparison"
            : canAddMore
              ? lng === "ar" ? "اختار من 2 لـ 4 عقارات وشوفهم جنب بعض" : "Pick 2 to 4 properties to see them side by side"
              : lng === "ar" ? "وصلت للحد الأقصى (4 عقارات)" : "Maximum of 4 properties reached"}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
