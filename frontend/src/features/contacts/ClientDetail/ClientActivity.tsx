import React from 'react'

function ClientActivity() {
    return (
        <><div className="border rounded-xl p-4 shadow-sm flex-shrink-0">
            <h3 className="font-semibold text-sm">Appointments</h3>
            <div className="text-center text-gray-500 text-xs mt-2">
                No appointments scheduled
            </div>
        </div>
            <div className="border rounded-xl p-4 shadow-sm flex-shrink-0">
                <h3 className="font-semibold text-sm mb-2">Recent Activities</h3>
                <div className="text-center text-gray-500 text-xs">
                    No recent activities
                </div>
            </div>
            <div className="border rounded-xl p-4 shadow-sm flex-1 overflow-y-auto">
                <h3 className="font-semibold text-sm mb-2">Property History</h3>
                <div className="text-center text-gray-500 text-xs">
                    No property history available
                </div>
            </div></>
    )
}

export default ClientActivity