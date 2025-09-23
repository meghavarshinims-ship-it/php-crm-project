// import React, { useState, useRef } from 'react';
// import { AlertCircle, X, MapPin, Upload } from 'lucide-react';

// // Types
// interface FormData {
//   // Basic Information
//   modelHomeName: string;
//   modelIdCode: string;
//   associatedDesignName: string;
//   community: string;
//   modelStatus: string;
//   status: 'active' | 'inactive';

//   // Location Details
//   address: string;
//   city: string;
//   state: string;
//   country: string;
//   zipcode: string;
//   latitude: string;
//   longitude: string;

//   // Specifications
//   squareFootage: string;
//   bedrooms: string;
//   bathrooms: string;
//   garageCapacity: string;
//   stories: string;

//   // Sales & Marketing
//   contactPerson: string;
//   marketingDescription: string;
//   virtualTourUrl: string;
//   videoUrl: string;
// }

// interface VisitingHour {
//   enabled: boolean;
//   start: string;
//   end: string;
// }

// interface VisitingHours {
//   Monday: VisitingHour;
//   Tuesday: VisitingHour;
//   Wednesday: VisitingHour;
//   Thursday: VisitingHour;
//   Friday: VisitingHour;
//   Saturday: VisitingHour;
//   Sunday: VisitingHour;
// }

// interface ImageFile {
//   id: number;
//   file: File;
//   url: string;
//   category: 'interior' | 'exterior' | 'elevation' | 'banner';
// }

// interface Errors {
//   [key: string]: string;
// }

// interface ModelHomesFormProps {
//   type?: 'add' | 'edit';
// }

// // Mock UI components with TypeScript
// interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
//   className?: string;
// }

// const Input: React.FC<InputProps> = ({ className = "", ...props }) => (
//   <input className={`flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:cursor-not-allowed disabled:opacity-50 ${className}`} {...props} />
// );

// interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
//   className?: string;
// }

// const Textarea: React.FC<TextareaProps> = ({ className = "", ...props }) => (
//   <textarea className={`flex min-h-[80px] w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:cursor-not-allowed disabled:opacity-50 ${className}`} {...props} />
// );

// interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
//   className?: string;
//   children: React.ReactNode;
// }

// const Label: React.FC<LabelProps> = ({ className = "", children, ...props }) => (
//   <label className={`text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 ${className}`} {...props}>
//     {children}
//   </label>
// );

// interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
//   className?: string;
//   variant?: 'default' | 'outline' | 'destructive';
//   children: React.ReactNode;
// }

// const Button: React.FC<ButtonProps> = ({ className = "", variant = "default", children, ...props }) => {
//   const baseClasses = "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none ring-offset-background";
//   const variantClasses = {
//     default: "bg-blue-600 text-white hover:bg-blue-700 h-10 py-2 px-4",
//     outline: "border border-gray-300 bg-white hover:bg-gray-50 h-10 py-2 px-4",
//     destructive: "bg-red-600 text-white hover:bg-red-700 h-10 py-2 px-4"
//   };

//   return (
//     <button className={`${baseClasses} ${variantClasses[variant]} ${className}`} {...props}>
//       {children}
//     </button>
//   );
// };

// interface SelectProps {
//   children: React.ReactNode;
//   value: string;
//   onValueChange: (value: string) => void;
//   disabled?: boolean;
// }

// const Select: React.FC<SelectProps> = ({ children, value, onValueChange, disabled = false }) => {
//   const [isOpen, setIsOpen] = useState<boolean>(false);

//   const handleSelect = (newValue: string) => {
//     onValueChange(newValue);
//     setIsOpen(false);
//   };

//   return (
//     <div className="relative">
//       <button
//         type="button"
//         className={`flex h-10 w-full items-center justify-between rounded-md border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:cursor-not-allowed disabled:opacity-50 ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
//         onClick={() => !disabled && setIsOpen(!isOpen)}
//         disabled={disabled}
//       >
//         <span>{value || 'Select...'}</span>
//         <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
//         </svg>
//       </button>
//       {isOpen && (
//         <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
//           {React.Children.map(children, (child) => {
//             if (React.isValidElement(child)) {
//               return React.cloneElement(child, { onSelect: handleSelect } as any);
//             }
//             return child;
//           })}
//         </div>
//       )}
//     </div>
//   );
// };

// interface SelectItemProps {
//   value: string;
//   children: React.ReactNode;
//   onSelect?: (value: string) => void;
// }

// const SelectItem: React.FC<SelectItemProps> = ({ value, children, onSelect }) => (
//   <div
//     className="px-3 py-2 text-sm hover:bg-gray-100 cursor-pointer"
//     onClick={() => onSelect?.(value)}
//   >
//     {children}
//   </div>
// );

// // Day time picker component
// interface DayTimePickerProps {
//   day: string;
//   startTime: string;
//   endTime: string;
//   onTimeChange: (day: string, type: 'start' | 'end', time: string) => void;
//   onToggle: (day: string, enabled: boolean) => void;
//   isEnabled: boolean;
// }

// const DayTimePicker: React.FC<DayTimePickerProps> = ({
//   day,
//   startTime,
//   endTime,
//   onTimeChange,
//   onToggle,
//   isEnabled
// }) => (
//   <div className="flex items-center gap-4 p-3 border rounded-md">
//     <input
//       type="checkbox"
//       checked={isEnabled}
//       onChange={(e) => onToggle(day, e.target.checked)}
//       className="w-4 h-4"
//     />
//     <span className="w-20 text-sm font-medium">{day}</span>
//     <Input
//       type="time"
//       value={startTime}
//       onChange={(e) => onTimeChange(day, 'start', e.target.value)}
//       disabled={!isEnabled}
//       className="w-32"
//     />
//     <span className="text-sm">to</span>
//     <Input
//       type="time"
//       value={endTime}
//       onChange={(e) => onTimeChange(day, 'end', e.target.value)}
//       disabled={!isEnabled}
//       className="w-32"
//     />
//   </div>
// );

// // Image upload component
// interface ImageGalleryProps {
//   images: ImageFile[];
//   onImagesChange: (images: ImageFile[]) => void;
//   category: 'interior' | 'exterior' | 'elevation' | 'banner';
// }

// const ImageGallery: React.FC<ImageGalleryProps> = ({ images, onImagesChange, category }) => {
//   const fileInputRef = useRef<HTMLInputElement>(null);

//   const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
//     const files = Array.from(e.target.files || []);
//     const newImages: ImageFile[] = files.map(file => ({
//       id: Date.now() + Math.random(),
//       file,
//       url: URL.createObjectURL(file),
//       category
//     }));
//     onImagesChange([...images, ...newImages]);
//   };

//   const removeImage = (id: number) => {
//     onImagesChange(images.filter(img => img.id !== id));
//   };

//   return (
//     <div>
//       <div className="grid grid-cols-3 gap-4 mb-4">
//         {images.filter(img => img.category === category).map((image) => (
//           <div key={image.id} className="relative">
//             <img
//               src={image.url}
//               alt={`${category} image`}
//               className="w-full h-32 object-cover rounded-md border"
//             />
//             <button
//               type="button"
//               onClick={() => removeImage(image.id)}
//               className="absolute top-2 right-2 bg-red-600 text-white rounded-full p-1 hover:bg-red-700"
//             >
//               <X className="w-4 h-4" />
//             </button>
//           </div>
//         ))}
//       </div>
//       <Button
//         type="button"
//         variant="outline"
//         onClick={() => fileInputRef.current?.click()}
//         className="w-full"
//       >
//         <Upload className="w-4 h-4 mr-2" />
//         Upload {category} Images
//       </Button>
//       <input
//         ref={fileInputRef}
//         type="file"
//         accept="image/*"
//         multiple
//         onChange={handleFileUpload}
//         className="hidden"
//       />
//     </div>
//   );
// };

// const ModelHomesForm: React.FC<ModelHomesFormProps> = ({ type = "add" }) => {
//   const [formData, setFormData] = useState<FormData>({
//     // Basic Information
//     modelHomeName: "",
//     modelIdCode: "",
//     associatedDesignName: "",
//     community: "",
//     modelStatus: "",
//     status: "active",

//     // Location Details
//     address: "",
//     city: "",
//     state: "",
//     country: "",
//     zipcode: "",
//     latitude: "",
//     longitude: "",

//     // Specifications
//     squareFootage: "",
//     bedrooms: "",
//     bathrooms: "",
//     garageCapacity: "",
//     stories: "",

//     // Sales & Marketing
//     contactPerson: "",
//     marketingDescription: "",
//     virtualTourUrl: "",
//     videoUrl: ""
//   });

//   const [visitingHours, setVisitingHours] = useState<VisitingHours>({
//     Monday: { enabled: false, start: "09:00", end: "17:00" },
//     Tuesday: { enabled: false, start: "09:00", end: "17:00" },
//     Wednesday: { enabled: false, start: "09:00", end: "17:00" },
//     Thursday: { enabled: false, start: "09:00", end: "17:00" },
//     Friday: { enabled: false, start: "09:00", end: "17:00" },
//     Saturday: { enabled: false, start: "09:00", end: "17:00" },
//     Sunday: { enabled: false, start: "09:00", end: "17:00" }
//   });

//   const [images, setImages] = useState<ImageFile[]>([]);
//   const [errors, setErrors] = useState<Errors>({});
//   const [loading, setLoading] = useState<boolean>(false);

//   // Mock data - replace with actual API calls
//   const designNames: string[] = ["Contemporary Classic", "Modern Luxury", "Traditional Colonial", "Rustic Farmhouse"];
//   const communityNames: string[] = ["Sunrise Valley", "Oak Creek", "Pine Ridge", "Meadowbrook"];
//   const salesReps: string[] = ["John Smith", "Sarah Johnson", "Mike Wilson", "Emily Davis"];

//   const modelStatusOptions: string[] = ["Open", "Under Construction", "Closed", "Coming Soon"];
//   const storiesOptions: string[] = ["One story", "2 story", "Multi-level"];

//   const alphanumericRegex = /^[a-zA-Z0-9]+$/;

//   const fieldRequiredMessages: Record<string, string> = {
//     modelHomeName: "Model Home Name is required.",
//     associatedDesignName: "Associated Design Name is required.",
//     community: "Community is required.",
//     modelStatus: "Model Status is required."
//   };

//   const validateField = (field: string, value: string): boolean => {
//     let error = "";

//     // Required fields validation
//     if (["modelHomeName", "associatedDesignName", "community", "modelStatus"].includes(field)) {
//       if (!value.trim()) {
//         error = fieldRequiredMessages[field] || "This field is required.";
//       }
//     }

//     // Model ID validation
//     if (field === "modelIdCode" && value && !alphanumericRegex.test(value)) {
//       error = "Model ID/Code must be alphanumeric only";
//     }

//     // URL validation
//     if ((field === "virtualTourUrl" || field === "videoUrl") && value) {
//       try {
//         new URL(value);
//       } catch {
//         error = "Please enter a valid URL";
//       }
//     }

//     setErrors(prev => ({ ...prev, [field]: error }));
//     return !error;
//   };

//   const validateForm = (): boolean => {
//     let isValid = true;
//     Object.entries(formData).forEach(([field, value]) => {
//       if (!validateField(field, value)) isValid = false;
//     });
//     return isValid;
//   };

//   const handleChange = (field: keyof FormData, value: string) => {
//     setFormData(prev => ({ ...prev, [field]: value }));
//     validateField(field, value);
//   };

//   const handleTimeChange = (day: string, type: 'start' | 'end', time: string) => {
//     setVisitingHours(prev => ({
//       ...prev,
//       [day]: { ...prev[day as keyof VisitingHours], [type]: time }
//     }));
//   };

//   const handleDayToggle = (day: string, enabled: boolean) => {
//     setVisitingHours(prev => ({
//       ...prev,
//       [day]: { ...prev[day as keyof VisitingHours], enabled }
//     }));
//   };

//   const handleMapClick = () => {
//     // Mock function - integrate with actual map service
//     alert("Map integration would open here to select location");
//   };

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     if (!validateForm()) return;

//     setLoading(true);
//     try {
//       // Mock API call
//       console.log("Form data:", formData);
//       console.log("Visiting hours:", visitingHours);
//       console.log("Images:", images);

//       alert("Model home saved successfully!");
//     } catch (error) {
//       console.error("Error:", error);
//       alert("Error saving model home");
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div className="space-y-6 py-4">
//       {/* Basic Information */}
//       <section className="px-2">
//         <h2 className="text-lg font-semibold mb-4 border-b-1 border-gray-300 pb-2">
//           Basic Information
//         </h2>
//         <div className="grid md:grid-cols-2 gap-6">
//           <div className="space-y-2">
//             <Label>
//               Model Home Name<span className="text-red-600">*</span>
//             </Label>
//             <Input
//               placeholder="Enter Model Home Name"
//               value={formData.modelHomeName}
//               onChange={(e) => handleChange("modelHomeName", e.target.value)}
//             />
//             {errors.modelHomeName && (
//               <p className="flex items-center gap-1 text-xs text-red-600 mt-1">
//                 <AlertCircle className="w-4 h-4" />
//                 {errors.modelHomeName}
//               </p>
//             )}
//           </div>

//           <div className="space-y-2">
//             <Label>Model ID / Code</Label>
//             <Input
//               placeholder="Enter Model ID/Code"
//               value={formData.modelIdCode}
//               onChange={(e) => handleChange("modelIdCode", e.target.value)}
//             />
//             {errors.modelIdCode && (
//               <p className="flex items-center gap-1 text-xs text-red-600 mt-1">
//                 <AlertCircle className="w-4 h-4" />
//                 {errors.modelIdCode}
//               </p>
//             )}
//           </div>

//           <div className="space-y-2">
//             <Label>
//               Associated Design Name<span className="text-red-600">*</span>
//             </Label>
//             <Select
//               value={formData.associatedDesignName}
//               onValueChange={(val) => handleChange("associatedDesignName", val)}
//             >
//               {designNames.map(name => (
//                 <SelectItem key={name} value={name}>
//                   {name}
//                 </SelectItem>
//               ))}
//             </Select>
//             {errors.associatedDesignName && (
//               <p className="flex items-center gap-1 text-xs text-red-600 mt-1">
//                 <AlertCircle className="w-4 h-4" />
//                 {errors.associatedDesignName}
//               </p>
//             )}
//           </div>

//           <div className="space-y-2">
//             <Label>
//               Community<span className="text-red-600">*</span>
//             </Label>
//             <Select
//               value={formData.community}
//               onValueChange={(val) => handleChange("community", val)}
//             >
//               {communityNames.map(name => (
//                 <SelectItem key={name} value={name}>
//                   {name}
//                 </SelectItem>
//               ))}
//             </Select>
//             {errors.community && (
//               <p className="flex items-center gap-1 text-xs text-red-600 mt-1">
//                 <AlertCircle className="w-4 h-4" />
//                 {errors.community}
//               </p>
//             )}
//           </div>

//           <div className="space-y-2">
//             <Label>
//               Model Status<span className="text-red-600">*</span>
//             </Label>
//             <Select
//               value={formData.modelStatus}
//               onValueChange={(val) => handleChange("modelStatus", val)}
//             >
//               {modelStatusOptions.map(status => (
//                 <SelectItem key={status} value={status}>
//                   {status}
//                 </SelectItem>
//               ))}
//             </Select>
//             {errors.modelStatus && (
//               <p className="flex items-center gap-1 text-xs text-red-600 mt-1">
//                 <AlertCircle className="w-4 h-4" />
//                 {errors.modelStatus}
//               </p>
//             )}
//           </div>

//           <div className="space-y-2">
//             <Label>Status</Label>
//             <div className="flex gap-4">
//               <label className="flex items-center gap-2">
//                 <input
//                   type="radio"
//                   name="status"
//                   value="active"
//                   checked={formData.status === "active"}
//                   onChange={(e) => handleChange("status", e.target.value as 'active' | 'inactive')}
//                 />
//                 Active
//               </label>
//               <label className="flex items-center gap-2">
//                 <input
//                   type="radio"
//                   name="status"
//                   value="inactive"
//                   checked={formData.status === "inactive"}
//                   onChange={(e) => handleChange("status", e.target.value as 'active' | 'inactive')}
//                 />
//                 Inactive
//               </label>
//             </div>
//           </div>
//         </div>
//       </section>

//       {/* Location Details */}
//       <section className="px-2">
//         <h2 className="text-lg font-semibold mb-4 border-b-1 border-gray-300 pb-2">
//           Location Details
//         </h2>
//         <div className="grid md:grid-cols-2 gap-6">
//           <div className="space-y-2 md:col-span-2">
//             <Label>Model Home Address</Label>
//             <Textarea
//               placeholder="Enter Address"
//               value={formData.address}
//               onChange={(e) => handleChange("address", e.target.value)}
//             />
//           </div>

//           <div className="space-y-2">
//             <Label>City</Label>
//             <Input
//               placeholder="Enter City"
//               value={formData.city}
//               onChange={(e) => handleChange("city", e.target.value)}
//             />
//           </div>

//           <div className="space-y-2">
//             <Label>State</Label>
//             <Input
//               placeholder="Enter State"
//               value={formData.state}
//               onChange={(e) => handleChange("state", e.target.value)}
//             />
//           </div>

//           <div className="space-y-2">
//             <Label>Country</Label>
//             <Input
//               placeholder="Enter Country"
//               value={formData.country}
//               onChange={(e) => handleChange("country", e.target.value)}
//             />
//           </div>

//           <div className="space-y-2">
//             <Label>Zipcode</Label>
//             <Input
//               placeholder="Enter Zipcode"
//               value={formData.zipcode}
//               onChange={(e) => handleChange("zipcode", e.target.value)}
//             />
//           </div>

//           <div className="space-y-2">
//             <Label>Latitude</Label>
//             <Input
//               placeholder="Latitude"
//               value={formData.latitude}
//               onChange={(e) => handleChange("latitude", e.target.value)}
//             />
//           </div>

//           <div className="space-y-2">
//             <Label>Longitude</Label>
//             <div className="flex gap-2">
//               <Input
//                 placeholder="Longitude"
//                 value={formData.longitude}
//                 onChange={(e) => handleChange("longitude", e.target.value)}
//               />
//               <Button type="button" onClick={handleMapClick} className="shrink-0">
//                 <MapPin className="w-4 h-4 mr-2" />
//                 Map
//               </Button>
//             </div>
//           </div>
//         </div>
//       </section>

//       {/* Specifications */}
//       <section className="px-2">
//         <h2 className="text-lg font-semibold mb-4 border-b-1 border-gray-300 pb-2">
//           Specifications
//         </h2>
//         <div className="grid md:grid-cols-2 gap-6">
//           <div className="space-y-2">
//             <Label>Square Footage</Label>
//             <Input
//               placeholder="Enter Square Footage"
//               type="number"
//               value={formData.squareFootage}
//               onChange={(e) => handleChange("squareFootage", e.target.value)}
//             />
//           </div>

//           <div className="space-y-2">
//             <Label>Bedrooms</Label>
//             <Input
//               placeholder="Enter Number of Bedrooms"
//               type="number"
//               value={formData.bedrooms}
//               onChange={(e) => handleChange("bedrooms", e.target.value)}
//             />
//           </div>

//           <div className="space-y-2">
//             <Label>Bathrooms</Label>
//             <Input
//               placeholder="Enter Number of Bathrooms"
//               type="number"
//               step="0.5"
//               value={formData.bathrooms}
//               onChange={(e) => handleChange("bathrooms", e.target.value)}
//             />
//           </div>

//           <div className="space-y-2">
//             <Label>Garage Capacity</Label>
//             <Input
//               placeholder="Enter Garage Capacity"
//               type="number"
//               value={formData.garageCapacity}
//               onChange={(e) => handleChange("garageCapacity", e.target.value)}
//             />
//           </div>

//           <div className="space-y-2">
//             <Label>Stories</Label>
//             <Select
//               value={formData.stories}
//               onValueChange={(val) => handleChange("stories", val)}
//             >
//               {storiesOptions.map(story => (
//                 <SelectItem key={story} value={story}>
//                   {story}
//                 </SelectItem>
//               ))}
//             </Select>
//           </div>
//         </div>
//       </section>

//       {/* Sales & Marketing */}
//       <section className="px-2">
//         <h2 className="text-lg font-semibold mb-4 border-b-1 border-gray-300 pb-2">
//           Sales & Marketing
//         </h2>

//         {/* Visiting Hours */}
//         <div className="space-y-4 mb-6">
//           <Label>Visiting Hours</Label>
//           <div className="space-y-3">
//             {Object.entries(visitingHours).map(([day, hours]) => (
//               <DayTimePicker
//                 key={day}
//                 day={day}
//                 startTime={hours.start}
//                 endTime={hours.end}
//                 isEnabled={hours.enabled}
//                 onTimeChange={handleTimeChange}
//                 onToggle={handleDayToggle}
//               />
//             ))}
//           </div>
//         </div>

//         <div className="grid md:grid-cols-2 gap-6">
//           <div className="space-y-2">
//             <Label>Contact Person</Label>
//             <Select
//               value={formData.contactPerson}
//               onValueChange={(val) => handleChange("contactPerson", val)}
//             >
//               {salesReps.map(rep => (
//                 <SelectItem key={rep} value={rep}>
//                   {rep}
//                 </SelectItem>
//               ))}
//             </Select>
//           </div>

//           <div className="space-y-2">
//             <Label>Virtual Tour URL</Label>
//             <Input
//               placeholder="Enter Virtual Tour URL"
//               type="url"
//               value={formData.virtualTourUrl}
//               onChange={(e) => handleChange("virtualTourUrl", e.target.value)}
//             />
//             {errors.virtualTourUrl && (
//               <p className="flex items-center gap-1 text-xs text-red-600 mt-1">
//                 <AlertCircle className="w-4 h-4" />
//                 {errors.virtualTourUrl}
//               </p>
//             )}
//           </div>

//           <div className="space-y-2 md:col-span-2">
//             <Label>Video URL</Label>
//             <Input
//               placeholder="Enter Video URL"
//               type="url"
//               value={formData.videoUrl}
//               onChange={(e) => handleChange("videoUrl", e.target.value)}
//             />
//             {errors.videoUrl && (
//               <p className="flex items-center gap-1 text-xs text-red-600 mt-1">
//                 <AlertCircle className="w-4 h-4" />
//                 {errors.videoUrl}
//               </p>
//             )}
//           </div>

//           <div className="space-y-2 md:col-span-2">
//             <Label>Marketing Description</Label>
//             <Textarea
//               placeholder="Enter Marketing Description"
//               value={formData.marketingDescription}
//               onChange={(e) => handleChange("marketingDescription", e.target.value)}
//               className="min-h-[120px]"
//             />
//           </div>
//         </div>

//         {/* Image Gallery */}
//         <div className="space-y-6 mt-6">
//           <Label>Image Gallery</Label>
//           <div className="grid md:grid-cols-2 gap-6">
//             <div>
//               <h4 className="font-medium mb-3">Interior Images</h4>
//               <ImageGallery
//                 images={images}
//                 onImagesChange={setImages}
//                 category="interior"
//               />
//             </div>
//             <div>
//               <h4 className="font-medium mb-3">Exterior Images</h4>
//               <ImageGallery
//                 images={images}
//                 onImagesChange={setImages}
//                 category="exterior"
//               />
//             </div>
//             <div>
//               <h4 className="font-medium mb-3">Elevation Images</h4>
//               <ImageGallery
//                 images={images}
//                 onImagesChange={setImages}
//                 category="elevation"
//               />
//             </div>
//             <div>
//               <h4 className="font-medium mb-3">Banner Images</h4>
//               <ImageGallery
//                 images={images}
//                 onImagesChange={setImages}
//                 category="banner"
//               />
//             </div>
//           </div>
//         </div>
//       </section>

//       {/* Submit Buttons */}
//       <div className="flex justify-end gap-4 pt-6">
//         <Button
//           type="button"
//           variant="outline"
//           className="px-6 w-[155px] h-[48px]"
//           disabled={loading}
//         >
//           Cancel
//         </Button>
//         <Button
//           type="button"
//           onClick={handleSubmit}
//           className="px-4 py-2 text-white rounded-md w-[155px] h-[48px] bg-blue-600"
//           disabled={loading}
//         >
//           {loading ? "Saving..." : type === "edit" ? "Update" : "Submit"}
//         </Button>
//       </div>
//     </div>
//   );
// };

// export default ModelHomesForm;

"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  RadioGroup,
  RadioGroupItem,
} from "@/components/ui/radio-group"

// 🔹 Validation schema
const formSchema = z.object({
  // Basic
  modelHomeName: z.string().min(1, "Model Home Name is required"),
  modelIdCode: z.string().regex(/^[a-zA-Z0-9]*$/, "Only alphanumeric allowed"),
  associatedDesignName: z.string().min(1, "Design Name is required"),
  community: z.string().min(1, "Community is required"),
  modelStatus: z.enum(["open", "under_construction", "closed", "coming_soon"], {
    required_error: "Model status is required",
  }),
  status: z.enum(["active", "inactive"]),
  // Location
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string().optional(),
  zipcode: z.string().optional(),
  latitude: z.string().optional(),
  longitude: z.string().optional(),
  // Specs
  squareFootage: z.string().optional(),
  bedrooms: z.string().optional(),
  bathrooms: z.string().optional(),
  garageCapacity: z.string().optional(),
  stories: z.enum(["one", "two", "multi"], {
    required_error: "Stories is required",
  }),
  // Sales & Marketing
  visitingHours: z.string().optional(),
  contactPerson: z.string().optional(),
  marketingDescription: z.string().optional(),
  virtualTour: z.string().url("Enter a valid URL").optional(),
  videoUrl: z.string().url("Enter a valid URL").optional(),
})

export default function ModelHomesForm() {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      modelHomeName: "",
      modelIdCode: "",
      associatedDesignName: "",
      community: "",
      modelStatus: "open",
      status: "active",
      address: "",
      city: "",
      state: "",
      country: "",
      zipcode: "",
      latitude: "",
      longitude: "",
      squareFootage: "",
      bedrooms: "",
      bathrooms: "",
      garageCapacity: "",
      stories: "one",
      visitingHours: "",
      contactPerson: "",
      marketingDescription: "",
      virtualTour: "",
      videoUrl: "",
    },
  })

  function onSubmit(values: z.infer<typeof formSchema>) {
    console.log("Form Submitted ✅", values)
    
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-10">
        {/* 🔹 Basic Information */}
        <section className="space-y-6">
          <h2 className="text-lg font-semibold">Basic Information</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {/* Model Home Name */}
            <FormField
              control={form.control}
              name="modelHomeName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Model Home Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter Model Home Name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Model ID / Code */}
            <FormField
              control={form.control}
              name="modelIdCode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Model ID / Code</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter Model ID" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Associated Design Name */}
            <FormField
              control={form.control}
              name="associatedDesignName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Associated Design Name</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select Design" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="design1">Design 1</SelectItem>
                      <SelectItem value="design2">Design 2</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Community */}
            <FormField
              control={form.control}
              name="community"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Community</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select Community" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="community1">Community 1</SelectItem>
                      <SelectItem value="community2">Community 2</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Model Status */}
            <FormField
              control={form.control}
              name="modelStatus"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Model Status</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select Status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="open">Open</SelectItem>
                      <SelectItem value="under_construction">Under Construction</SelectItem>
                      <SelectItem value="closed">Closed</SelectItem>
                      <SelectItem value="coming_soon">Coming Soon</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Status */}
            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <FormControl>
                    <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex gap-6">
                      <FormItem className="flex items-center space-x-2">
                        <RadioGroupItem value="active" />
                        <FormLabel>Active</FormLabel>
                      </FormItem>
                      <FormItem className="flex items-center space-x-2">
                        <RadioGroupItem value="inactive" />
                        <FormLabel>Inactive</FormLabel>
                      </FormItem>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </section>

        {/* 🔹 Location Details */}
        <section className="space-y-6">
          <h2 className="text-lg font-semibold">Location Details</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <FormField control={form.control} name="address" render={({ field }) => (
              <FormItem>
                <FormLabel>Address</FormLabel>
                <FormControl><Textarea placeholder="Enter address" {...field} /></FormControl>
              </FormItem>
            )} />
            <FormField control={form.control} name="city" render={({ field }) => (
              <FormItem><FormLabel>City</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
            )} />
            <FormField control={form.control} name="state" render={({ field }) => (
              <FormItem><FormLabel>State</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
            )} />
            <FormField control={form.control} name="country" render={({ field }) => (
              <FormItem><FormLabel>Country</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
            )} />
            <FormField control={form.control} name="zipcode" render={({ field }) => (
              <FormItem><FormLabel>Zipcode</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
            )} />
            <FormField control={form.control} name="latitude" render={({ field }) => (
              <FormItem><FormLabel>Latitude</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
            )} />
            <FormField control={form.control} name="longitude" render={({ field }) => (
              <FormItem><FormLabel>Longitude</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
            )} />
          </div>
        </section>

        {/* 🔹 Specifications */}
        <section className="space-y-6">
          <h2 className="text-lg font-semibold">Specifications</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <FormField control={form.control} name="squareFootage" render={({ field }) => (
              <FormItem><FormLabel>Square Footage</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
            )} />
            <FormField control={form.control} name="bedrooms" render={({ field }) => (
              <FormItem><FormLabel>Bedrooms</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
            )} />
            <FormField control={form.control} name="bathrooms" render={({ field }) => (
              <FormItem><FormLabel>Bathrooms</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
            )} />
            <FormField control={form.control} name="garageCapacity" render={({ field }) => (
              <FormItem><FormLabel>Garage Capacity</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
            )} />
            <FormField control={form.control} name="stories" render={({ field }) => (
              <FormItem>
                <FormLabel>Stories</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Select Story" /></SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="one">One Story</SelectItem>
                    <SelectItem value="two">Two Story</SelectItem>
                    <SelectItem value="multi">Multi-level</SelectItem>
                  </SelectContent>
                </Select>
              </FormItem>
            )} />
          </div>
        </section>

        {/* 🔹 Sales & Marketing */}
        <section className="space-y-6">
          <h2 className="text-lg font-semibold">Sales & Marketing</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <FormField control={form.control} name="visitingHours" render={({ field }) => (
              <FormItem><FormLabel>Visiting Hours</FormLabel><FormControl><Input placeholder="Mon - 10 AM to 4 PM" {...field} /></FormControl></FormItem>
            )} />
            <FormField control={form.control} name="contactPerson" render={({ field }) => (
              <FormItem>
                <FormLabel>Contact Person</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Select Sales Rep" /></SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="rep1">John Doe</SelectItem>
                    <SelectItem value="rep2">Jane Smith</SelectItem>
                  </SelectContent>
                </Select>
              </FormItem>
            )} />
          </div>

          {/* Marketing Description */}
          <FormField control={form.control} name="marketingDescription" render={({ field }) => (
            <FormItem><FormLabel>Marketing Description</FormLabel><FormControl><Textarea placeholder="Enter Description" {...field} /></FormControl></FormItem>
          )} />

          {/* Virtual Tour + Video URL */}
          <div className="grid md:grid-cols-2 gap-6">
            <FormField control={form.control} name="virtualTour" render={({ field }) => (
              <FormItem><FormLabel>Virtual Tour URL</FormLabel><FormControl><Input type="url" {...field} /></FormControl></FormItem>
            )} />
            <FormField control={form.control} name="videoUrl" render={({ field }) => (
              <FormItem><FormLabel>Video URL</FormLabel><FormControl><Input type="url" {...field} /></FormControl></FormItem>
            )} />
          </div>
        </section>

        {/* 🔹 Submit Buttons */}
        <div className="flex justify-end gap-4">
          <Button type="button" variant="outline" className="w-[155px] h-[48px]">Cancel</Button>
          <Button type="submit" className="w-[155px] h-[48px] bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]">Submit</Button>
        </div>
      </form>
    </Form>
  )
}
