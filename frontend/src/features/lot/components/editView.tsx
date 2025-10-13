import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import EditForm from './editForm';
import FileManagement from '@/features/community/$id/file-management';
import { useSearch } from '@tanstack/react-router';
const tabTriggerClasses = `
  rounded-none border-0 px-0 py-4 text-[14px] font-normal text-gray-700 
  focus-visible:ring-0 
  data-[state=active]:border-b-2 
  data-[state=active]:border-blue-600 
  data-[state=active]:bg-[var(--Surfaces---surface-subtle,#F9F9FF)] 
  data-[state=active]:text-blue-600
`;

const EditView: React.FC = () => {


  const { id }: any = useSearch({ from: '/$identifier/_authenticated/lot/editLot' })


  return (
    <div className="space-y-6 rounded-md bg-white">
      <Tabs defaultValue="edit" className="w-full">
        <TabsList className="grid w-full grid-cols-2 border-b bg-white sm:grid-cols-3 lg:grid-cols-6 shadow-none py-0 rounded-bl-none rounded-br-none px-0">
          <TabsTrigger value="edit" className={tabTriggerClasses}>
            Homes Basic Information
          </TabsTrigger>

          <TabsTrigger value="file" className={tabTriggerClasses}>
            Homes Gallery
          </TabsTrigger>

       
        </TabsList>

        <TabsContent value="edit">
          <EditForm />
        </TabsContent>

        <TabsContent value="file">
          <FileManagement id={id} type="homes" />
        </TabsContent>

    
      </Tabs>
    </div>
  );
};

export default EditView;
