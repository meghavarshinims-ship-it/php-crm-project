import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import EditForm from './editForm';
import { FileManager } from './FileManager';
const EditView: React.FC = () => {


  return (

     <div className="bg-white p-4 rounded-md ctl-block-border space-y-6">


  <Tabs defaultValue="edit" className="w-full">
   <TabsList className="flex gap-6 bg-transparent p-0 rounded-r-none rounded-l-none">

    <TabsTrigger className="relative pb-2 text-base font-medium data-[state=active]:text-[var(--crm-btn-color)] px-4 text-gray-600 
            after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:bg-[#5D5BD4] after:scale-x-0 
            data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-[#F9F9FF] py-6"
             value="edit"   >Lot Basic Information</TabsTrigger>
    <TabsTrigger value="file"
     className="relative pb-2 text-base font-medium data-[state=active]:text-[var(--crm-btn-color)] px-4 text-gray-600 
            after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:bg-[#5D5BD4] after:scale-x-0 
            data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-[#F9F9FF] py-6"
             
    >File Management</TabsTrigger>
  </TabsList>


  <TabsContent value="edit"><EditForm/></TabsContent>

  <TabsContent value="file"><FileManager/></TabsContent>


</Tabs>
</div>


  );
};

export default EditView;
