'use client';

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Download,
  Filter,
  MoreHorizontal,
  Search,
  UserPlus,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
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

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
} from "@/components/ui/pagination";

import { Label } from "@/components/ui/label"
import {API_BASE_URL, API_ENDPOINTS, Student, StudentStats, fetchApi } from "@/lib/api"
import { useEffect, useState } from "react"
import { ExportButton } from "@/components/ExportButton"
import { StudentProfileDialog } from "@/components/student-profile-dialog"
import { StudentAttendanceDialog } from "@/components/student-attendance-dialog"
import { SendNotificationDialog } from "@/components/send-notification-dialog"
import { useToast } from "@/components/ui/use-toast"
import { Department } from "@/lib/api" 

export default function StudentsPage() {
  const [stats, setStats] = useState<StudentStats | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState<string>("");
  const [currentTab, setCurrentTab] = useState<'all' | 'low-attendance' | 'perfect-attendance'>('all');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [attendanceOpen, setAttendanceOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  
  const { toast } = useToast();

   const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: '',
    student_id: '',
    full_name: '',
    department_id: ''
  })

   const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleRoleChange = (value: string) => {
    setFormData({ ...formData, role: value })
  }

  const handleDepartmentChange = (value: string) => {
    setFormData({ ...formData, department_id: value })
  }

const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault()

  // 👇 Debug log to inspect form before validation
  console.log("Form data before submit:", formData)

  // Client-side validation
  const errors: string[] = []

  if (formData.password.length < 8) {
    errors.push('Password must be at least 8 characters long')
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(formData.email)) {
    errors.push('Please enter a valid email address')
  }

  if (formData.role === 'student') {
    if (!formData.student_id.trim()) errors.push('Student ID is required for student registration')
    if (!formData.full_name.trim()) errors.push('Full name is required for student registration')
    if (!formData.department_id.trim()) errors.push('Department is required for student registration')
  }

  if (!formData.name.trim()) errors.push('Name is required')
  if (!formData.role) errors.push('Please select a role')

  if (errors.length > 0) {
    console.warn("Validation errors:", errors)
    toast({
      title: "Validation Error",
      description: errors[0],
      variant: "destructive",
    })
    return
  }
const payload = {
  name: formData.name,
  full_name: formData.full_name || formData.name,
  email: formData.email,
  student_id: formData.student_id,
  password: formData.password,
  role: formData.role,
  department_id: formData.department_id 
}

  console.log('API_BASE_URL:', API_BASE_URL)
  console.log('Registration endpoint:', API_ENDPOINTS.studentRegister)
  console.log('Payload to be submitted:', JSON.stringify(formData, null, 2)) // nicely formatted

  try {
    const response = await fetchApi(API_ENDPOINTS.studentRegister, {
      method: 'POST',
      body: JSON.stringify(formData)
    })

    console.log("API Response:", response) // 👈 log the response from backend

    const successMessage = formData.role === 'student' 
      ? 'Student successfully registered'
      : 'Staff successfully registered'

    toast({ title: "Success", description: successMessage })

    setFormData({
      name: '',
      email: '',
      password: '',
      role: '',
      student_id: '',
      full_name: '',
      department_id: ''
    })

    // Refresh the student list after successful registration
    fetchStudents(selectedDepartment, currentTab === 'all' ? 'all' : currentTab === 'low-attendance' ? 'low' : 'perfect');

  } catch (err: any) {
    console.error('Registration failed:', err)
    let errorMessage = 'Failed to register user'
    if (err.message.includes('422')) errorMessage = 'Validation failed. Please check your input.'
    else if (err.message.toLowerCase().includes('email')) errorMessage = 'Email address already exists.'
    else if (err.message.toLowerCase().includes('student_id')) errorMessage = 'Student ID already exists.'
    else if (err.message.toLowerCase().includes('password')) errorMessage = 'Password does not meet requirements.'
    else if (err.message.toLowerCase().includes('unique')) errorMessage = 'Duplicate entry detected.'

    toast({
      title: "Registration Failed",
      description: errorMessage,
      variant: "destructive",
    })
  }
}

  const fetchStudents = async (department?: string, attendance?: 'low' | 'perfect' | 'all') => {
    try {
      setLoading(true);
      const actualDepartment = department && !['_all', '_none'].includes(department) ? department : undefined;
      const data = await fetchApi<StudentStats>(API_ENDPOINTS.studentStats(actualDepartment, attendance));
      setStats(data);
      setError(null);
    } catch (err) {
      setError('Failed to load student data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

 const fetchDepartments = async () => {
    try {
      const data = await fetchApi<Department[]>(API_ENDPOINTS.departments)
      setDepartments(data)
    } catch (err) {
      console.error("Failed to fetch departments:", err)
    }
  }

  useEffect(() => {
    const attendanceMap = {
      'all': 'all' as const,
      'low-attendance': 'low' as const,
      'perfect-attendance': 'perfect' as const
    };
    
    fetchStudents(selectedDepartment, attendanceMap[currentTab]);
    fetchDepartments();
  }, [selectedDepartment, currentTab]);

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedDepartment, currentTab]);

  // Debug log for departments
  useEffect(() => {
    console.log('Available departments:', stats?.departments);
  }, [stats]);

  const filteredStudents = stats?.students.filter(student => 
    student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.student_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (student.department.toLowerCase() || '').includes(searchTerm.toLowerCase())
  ) || [];

  // Pagination calculations
  const totalItems = filteredStudents.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentStudents = filteredStudents.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleItemsPerPageChange = (value: string) => {
    setItemsPerPage(parseInt(value));
    setCurrentPage(1); // Reset to first page when changing items per page
  };

  const handleMarkAbsent = async (student: Student) => {
    try {
      await fetchApi(API_ENDPOINTS.studentMarkAbsent(student.id), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      toast({
        title: "Success",
        description: `${student.name} has been marked as absent.`,
      });

      // Refresh the student list
      fetchStudents(selectedDepartment, currentTab === 'all' ? 'all' : currentTab === 'low-attendance' ? 'low' : 'perfect');
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to mark student as absent. Please try again.",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return <div className="w-full h-full p-6">Loading...</div>;
  }

  if (error) {
    return (
      <div className="w-full h-full p-6">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Students</h1>
          <p className="text-muted-foreground">Manage and view student attendance records</p>
        </div>
        <div className="flex items-center space-x-4">
          <Dialog>
            <DialogTrigger asChild>
              <Button>
                <UserPlus className="mr-2 h-4 w-4" />
                Add Student
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Student</DialogTitle>
                <DialogDescription>Enter the details of the new student to add them to the system.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                   <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="name">Name</Label>
                  <Input
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="Enter name"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="Enter email"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    placeholder="Enter password"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="role">Role</Label>
                  <Select onValueChange={handleRoleChange} value={formData.role}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="staff">Staff</SelectItem>
                      <SelectItem value="student">Student</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {formData.role === 'student' && (
                  <>
                    <div>
                      <Label htmlFor="student_id">Student ID</Label>
                      <Input
                        id="student_id"
                        name="student_id"
                        value={formData.student_id}
                        onChange={handleInputChange}
                        placeholder="Enter student ID"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="full_name">Full Name</Label>
                      <Input
                        id="full_name"
                        name="full_name"
                        value={formData.full_name}
                        onChange={handleInputChange}
                        placeholder="Enter full name"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="department">Department</Label>
                      <Select onValueChange={handleDepartmentChange} value={formData.department_id}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select department" />
                        </SelectTrigger>
                        <SelectContent>
                          {departments.map(dept => (
                            <SelectItem key={dept.id} value={dept.id}>{dept.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                )}
                
              </form>
              </div>
              <DialogFooter>
               <Button type="submit" className="w-full" onClick={handleSubmit}>Register</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            type="search" 
            placeholder="Search students by name, ID, or department..." 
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
          <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Departments" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="_all">All Departments</SelectItem>
              {departments.map(dept => (
                <SelectItem key={dept.id} value={dept.id}>{dept.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Tabs value={currentTab} onValueChange={(value: any) => setCurrentTab(value)}>
        <TabsList className="mb-6">
          <TabsTrigger value="all">
            All Students ({stats?.summary.total_students || 0})
          </TabsTrigger>
          <TabsTrigger value="low-attendance">
            Low Attendance ({stats?.summary.low_attendance_count || 0})
          </TabsTrigger>
          <TabsTrigger value="perfect-attendance">
            Perfect Attendance ({stats?.summary.perfect_attendance_count || 0})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="m-0">
          <StudentTable 
            students={currentStudents}
            totalItems={totalItems}
            currentPage={currentPage}
            itemsPerPage={itemsPerPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            onItemsPerPageChange={handleItemsPerPageChange}
            showExport={currentTab === 'all'}
            showNotify={currentTab === 'low-attendance'}
            showRecognition={currentTab === 'perfect-attendance'}
            onViewProfile={(student) => {
              setSelectedStudent(student);
              setProfileOpen(true);
            }}
            onViewAttendance={(student) => {
              setSelectedStudent(student);
              setAttendanceOpen(true);
            }}
            onSendNotification={(student) => {
              setSelectedStudent(student);
              setNotificationOpen(true);
            }}
            onMarkAbsent={handleMarkAbsent}
          />
        </TabsContent>

        <TabsContent value="low-attendance" className="m-0">
          <StudentTable 
            students={currentStudents}
            totalItems={totalItems}
            currentPage={currentPage}
            itemsPerPage={itemsPerPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            onItemsPerPageChange={handleItemsPerPageChange}
            showExport={currentTab === 'all'}
            showNotify={currentTab === 'low-attendance'}
            showRecognition={currentTab === 'perfect-attendance'}
            onViewProfile={(student) => {
              setSelectedStudent(student);
              setProfileOpen(true);
            }}
            onViewAttendance={(student) => {
              setSelectedStudent(student);
              setAttendanceOpen(true);
            }}
            onSendNotification={(student) => {
              setSelectedStudent(student);
              setNotificationOpen(true);
            }}
            onMarkAbsent={handleMarkAbsent}
          />
        </TabsContent>

        <TabsContent value="perfect-attendance" className="m-0">
          <StudentTable 
            students={currentStudents}
            totalItems={totalItems}
            currentPage={currentPage}
            itemsPerPage={itemsPerPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            onItemsPerPageChange={handleItemsPerPageChange}
            showExport={currentTab === 'all'}
            showNotify={currentTab === 'low-attendance'}
            showRecognition={currentTab === 'perfect-attendance'}
            onViewProfile={(student) => {
              setSelectedStudent(student);
              setProfileOpen(true);
            }}
            onViewAttendance={(student) => {
              setSelectedStudent(student);
              setAttendanceOpen(true);
            }}
            onSendNotification={(student) => {
              setSelectedStudent(student);
              setNotificationOpen(true);
            }}
            onMarkAbsent={handleMarkAbsent}
          />
        </TabsContent>
      </Tabs>

      <StudentProfileDialog
        student={selectedStudent}
        open={profileOpen}
        onOpenChange={setProfileOpen}
      />

      <StudentAttendanceDialog
        student={selectedStudent}
        open={attendanceOpen}
        onOpenChange={setAttendanceOpen}
      />

      <SendNotificationDialog
        student={selectedStudent}
        open={notificationOpen}
        onOpenChange={setNotificationOpen}
      />
    </div>
  )
}

interface StudentTableProps {
  students: Student[];
  totalItems: number;
  currentPage: number;
  itemsPerPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onItemsPerPageChange: (value: string) => void;
  showExport?: boolean;
  showNotify?: boolean;
  showRecognition?: boolean;
  onViewProfile: (student: Student) => void;
  onViewAttendance: (student: Student) => void;
  onSendNotification: (student: Student) => void;
  onMarkAbsent: (student: Student) => void;
}

function StudentTable({ 
  students, 
  totalItems,
  currentPage,
  itemsPerPage,
  totalPages,
  onPageChange,
  onItemsPerPageChange,
  showExport, 
  showNotify, 
  showRecognition,
  onViewProfile,
  onViewAttendance,
  onSendNotification,
  onMarkAbsent
}: StudentTableProps) {
  
  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  const renderPaginationItems = () => {
    const items = [];
    const maxVisible = 5; // Maximum number of page buttons to show
    
    let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
    let endPage = Math.min(totalPages, startPage + maxVisible - 1);
    
    // Adjust start if we're near the end
    if (endPage - startPage < maxVisible - 1) {
      startPage = Math.max(1, endPage - maxVisible + 1);
    }

    for (let page = startPage; page <= endPage; page++) {
      items.push(
        <PaginationItem key={page}>
          <PaginationLink
            onClick={() => onPageChange(page)}
            isActive={page === currentPage}
            className="cursor-pointer"
          >
            {page}
          </PaginationLink>
        </PaginationItem>
      );
    }

    return items;
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Student Directory</CardTitle>
          <CardDescription>
            Showing {startItem}-{endItem} of {totalItems} students
          </CardDescription>
        </div>
        <div className="flex items-center space-x-2">
          {/* Items per page selector */}
          <div className="flex items-center space-x-2">
            <span className="text-sm text-muted-foreground">Show:</span>
            <Select value={itemsPerPage.toString()} onValueChange={onItemsPerPageChange}>
              <SelectTrigger className="w-20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="5">5</SelectItem>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="20">20</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="100">100</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          {showExport && <ExportButton students={students} />}
          {showNotify && (
            <Button variant="outline">
              <AlertCircle className="mr-2 h-4 w-4" />
              Send Notifications
            </Button>
          )}
          {showRecognition && (
            <Button variant="outline">
              <CheckCircle2 className="mr-2 h-4 w-4" />
              Send Recognition
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left py-3 px-4 font-medium">Student</th>
                <th className="text-left py-3 px-4 font-medium">ID</th>
                <th className="text-left py-3 px-4 font-medium">Department</th>
                <th className="text-left py-3 px-4 font-medium">Overall Attendance</th>
                <th className="text-left py-3 px-4 font-medium">Last Present</th>
                <th className="text-left py-3 px-4 font-medium">Status</th>
                <th className="text-left py-3 px-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student.id} className="border-b">
                  <td className="py-3 px-4">
                    <div className="flex items-center">
                      <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center mr-3">
                        <span className="text-xs font-medium">
                          {student.name.split(" ").map(n => n[0]).join("")}
                        </span>
                      </div>
                      <div>
                        {student.name}
                        <div className="text-xs text-muted-foreground">{student.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4">{student.student_id}</td>
                  <td className="py-3 px-4">{student.department || 'N/A'}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center space-x-2">
                      <div className="w-full max-w-[100px] bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${
                            student.attendance_rate < 75 ? "bg-red-500" : 
                            student.attendance_rate >= 90 ? "bg-green-500" : "bg-teal-600"
                          }`}
                          style={{ width: `${student.attendance_rate}%` }}
                        ></div>
                      </div>
                      <span className="text-xs font-medium">
                        {student.attendance_rate}% ({student.classes_attended}/{student.total_classes})
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    {student.last_attendance 
                      ? new Date(student.last_attendance).toLocaleDateString()
                      : 'Never'
                    }
                  </td>
                  <td className="py-3 px-4">
                    <Badge
                      className={
                        student.status === "At Risk"
                          ? "bg-red-500"
                          : student.status === "Excellent"
                            ? "bg-green-500"
                            : "bg-teal-600"
                      }
                    >
                      {student.status}
                    </Badge>
                  </td>
                  <td className="py-3 px-4">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => onViewProfile(student)}>
                          View Profile
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onViewAttendance(student)}>
                          View Attendance
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
              {students.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-muted-foreground">
                    No students found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4">
            <div className="text-sm text-muted-foreground">
              Showing {startItem} to {endItem} of {totalItems} entries
            </div>
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                    className={`cursor-pointer ${currentPage === 1 ? 'pointer-events-none opacity-50' : ''}`}
                  />
                </PaginationItem>
                
                {renderPaginationItems()}
                
                <PaginationItem>
                  <PaginationNext
                    onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
                    className={`cursor-pointer ${currentPage === totalPages ? 'pointer-events-none opacity-50' : ''}`}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </CardContent>
    </Card>
  );
}