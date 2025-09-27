import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import EditForm from './editForm';
import LotList from './LotList';
import FileUploadManager from './FileUploadManager';

const tabTriggerClasses =
  'relative px-4 py-3 text-base font-medium text-gray-600 ' +
  'after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:scale-x-0 ' +
  'after:bg-[#5D5BD4] after:transition-transform ' +
  'data-[state=active]:bg-[#F9F9FF] ' +
  'data-[state=active]:text-[var(--crm-btn-color)] ' +
  'data-[state=active]:shadow-none ' +
  'data-[state=active]:after:scale-x-100';

const EditView: React.FC = () => {
  return (
    <div className="ctl-block-border space-y-6 rounded-md bg-white p-4">
      <Tabs defaultValue="edit" className="w-full">
        <TabsList className="flex gap-3 flex-wrap bg-transparent p-0 rounded-none">
          <TabsTrigger value="edit" className={tabTriggerClasses}>
            Lot Basic Information
          </TabsTrigger>

          <TabsTrigger value="file" className={tabTriggerClasses}>
            File Management
          </TabsTrigger>

          <TabsTrigger value="list" className={tabTriggerClasses}>
            Lot
          </TabsTrigger>
        </TabsList>

        <TabsContent value="edit">
          <EditForm />
        </TabsContent>

        <TabsContent value="file">
          <FileUploadManager />
        </TabsContent>

        <TabsContent value="list">
          <LotList />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default EditView;
