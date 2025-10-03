'use client';

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  BookOpen,
  Calendar,
  ChevronDown,
  Clock,
  Download,
  Filter,
  MoreHorizontal,
  Plus,
  Search,
  User,
  Users,
  Palette,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { API_BASE_URL, API_ENDPOINTS, Module, NewModule, fetchApi } from "@/lib/api"
import { useEffect, useState } from "react"
import { useToast } from "@/components/ui/use-toast"

// Color options for modules based on your color coding system
const MODULE_COLORS = [
  { name: "COICT Core", color: "#22C55E", description: "Green - COICT Core Modules" },
  { name: "UBBS", color: "#EAB308", description: "Yellow - UBBS Modules" },
  { name: "COICT Elective", color: "#3B82F6", description: "Blue - COICT Elective Modules" },
  { name: "COSS Elective", color: "#F97316", description: "Orange - COSS Elective Module" },
  { name: "Custom", color: "#8B5CF6", description: "Purple - Custom Color" },
];

export default function ModulesPage() {
  const [modules, setModules] = useState<Module[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const { toast } = useToast()

  // Form state for adding new module
  const [newModule, setNewModule] = useState<NewModule>({
    name: "",
    color: "",

  })

  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof NewModule, string>>>({})
  const [customColor, setCustomColor] = useState("#000000")

  const validateForm = () => {
    const errors: Partial<Record<keyof NewModule, string>> = {}

    if (!newModule.name.trim()) errors.name = "Module name is required"
    if (!newModule.color.trim()) errors.color = "Module color is required"

    // Validate hex color format
    const hexRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/
    if (newModule.color && !hexRegex.test(newModule.color)) {
      errors.color = "Please enter a valid hex color code (e.g., #FF0000)"
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleAddModule = async () => {
    if (!validateForm()) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields correctly.",
        variant: "destructive",
      })
      return
    }

    try {
      const payload = {
        name: newModule.name.trim(),
        color: newModule.color
      };

      console.log('Sending payload:', payload);

      // Use the correct API endpoint
      const response = await fetchApi<{ success: boolean; message: string; data: Module }>(API_ENDPOINTS.modules, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      toast({
        title: "Success",
        description: response.message || "Module added successfully",
      })

      // Reset form and close dialog
      setNewModule({
        name: "",
        color: ""
      })
      setCustomColor("#000000")
      setAddDialogOpen(false)

      // Refresh modules
      await fetchModules()
    } catch (err: any) {
      console.error('Failed to add module:', err)
      toast({
        title: "Error",
        description: err.message || "Failed to add module. Please try again.",
        variant: "destructive",
      })
    }
  }

  const fetchModules = async () => {
    try {
      setLoading(true)
      // Use API_BASE_URL directly for fetching modules
      const response = await fetchApi<Module[] | { data: Module[] }>(`${API_BASE_URL}/modules`)
      const data = Array.isArray(response) ? response : response.data || []
      setModules(data)
      setError(null)
    } catch (err) {
      setError("Failed to load modules")
      console.error(err)
      toast({
        title: "Error",
        description: "Failed to load modules. Please refresh the page.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchModules()
  }, [])

  const filteredModules = modules.filter(module =>
    module.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleColorSelect = (color: string) => {
    setNewModule({ ...newModule, color });
  }

  const handleCustomColorChange = (color: string) => {
    setCustomColor(color);
    setNewModule({ ...newModule, color });
  }

  if (loading) {
    return <div className="w-full h-full p-6">Loading...</div>
  }

  if (error) {
    return (
      <div className="w-full h-full p-6">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative">
          {error}
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen overflow-y-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Modules</h1>
          <p className="text-muted-foreground">Manage academic modules and their classifications</p>
        </div>
        <div className="flex items-center space-x-4">
          <Button onClick={() => setAddDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Module
          </Button>
        </div>
      </div>

           {/* Color Legend */}
           
      <div className="mb-6 p-4 bg-gray-50 rounded-lg">
        <h3 className="text-sm font-semibold mb-2">Module Color Coding:</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
          <div className="flex items-center">
            <div className="w-4 h-4 rounded mr-2" style={{ backgroundColor: "#22C55E" }}></div>
            <span>COICT Core</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-4 rounded mr-2" style={{ backgroundColor: "#EAB308" }}></div>
            <span>UBBS</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-4 rounded mr-2" style={{ backgroundColor: "#3B82F6" }}></div>
            <span>COICT Elective</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-4 rounded mr-2" style={{ backgroundColor: "#F97316" }}></div>
            <span>COSS Elective</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search modules by name..."
            className="pl-8 w-full"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline" className="flex items-center">
            <Filter className="mr-2 h-4 w-4" />
            Filters
            <ChevronDown className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pb-6">
        {filteredModules.map((module) => (
          <Card key={module.id}>
            <CardHeader className="pb-2">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <CardTitle className="flex items-center">
                    <div 
                      className="w-4 h-4 rounded mr-2 flex-shrink-0" 
                      style={{ backgroundColor: module.color }}
                    ></div>
                    {module.name}
                  </CardTitle>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="h-8 w-8 p-0">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem>Edit</DropdownMenuItem>
                    <DropdownMenuItem className="text-red-600">Delete</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center text-sm">
                  <Palette className="mr-2 h-4 w-4 text-muted-foreground" />
                  <span className="font-mono text-xs">{module.color}</span>
                </div>
                {/* <div className="text-xs text-muted-foreground">
                  ID: {module.id}
                </div> */}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredModules.length === 0 && !loading && (
        <div className="text-center py-12">
          <BookOpen className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-lg font-medium">No modules found</h3>
          <p className="text-muted-foreground">
            {searchTerm ? "Try adjusting your search terms." : "Get started by adding your first module."}
          </p>
        </div>
      )}

      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Module</DialogTitle>
            <DialogDescription>Enter the details of the new module to add it to the system.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">
                Module Name
              </Label>
              <Input
                id="name"
                value={newModule.name}
                onChange={(e) => setNewModule({ ...newModule, name: e.target.value })}
                placeholder="Database Systems"
                className={formErrors.name ? "border-red-500" : ""}
              />
              {formErrors.name && (
                <p className="text-red-500 text-sm">{formErrors.name}</p>
              )}
            </div>

            <div className="grid gap-2">
              <Label>Module Color</Label>
              <div className="grid grid-cols-2 gap-2">
                {MODULE_COLORS.map((colorOption) => (
                  <button
                    key={colorOption.name}
                    type="button"
                    onClick={() => handleColorSelect(colorOption.color)}
                    className={`flex items-center p-2 border rounded-md hover:bg-gray-50 transition-colors ${
                      newModule.color === colorOption.color ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                    }`}
                  >
                    <div 
                      className="w-4 h-4 rounded mr-2" 
                      style={{ backgroundColor: colorOption.color }}
                    ></div>
                    <div className="text-left">
                      <div className="text-xs font-medium">{colorOption.name}</div>
                    </div>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 mt-2">
                <Label htmlFor="custom-color" className="text-sm">Custom:</Label>
                <input
                  id="custom-color"
                  type="color"
                  value={customColor}
                  onChange={(e) => handleCustomColorChange(e.target.value)}
                  className="w-12 h-8 border rounded cursor-pointer"
                />
                <Input
                  value={newModule.color}
                  onChange={(e) => setNewModule({ ...newModule, color: e.target.value })}
                  placeholder="#000000"
                  className={`flex-1 font-mono text-sm ${formErrors.color ? "border-red-500" : ""}`}
                />
              </div>
              {formErrors.color && (
                <p className="text-red-500 text-sm">{formErrors.color}</p>
              )}
            </div>

            {newModule.color && (
              <div className="p-3 bg-gray-50 rounded-md">
                <p className="text-sm text-muted-foreground mb-2">Preview:</p>
                <div className="flex items-center">
                  <div 
                    className="w-4 h-4 rounded mr-2" 
                    style={{ backgroundColor: newModule.color }}
                  ></div>
                  <span className="font-medium">{newModule.name || "Module Name"}</span>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddModule}>
              Add Module
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}