import React from 'react'
import { useTranslation } from 'react-i18next'

interface RequestData {
  applicantName: string
  reason: string
  attachments?: string[]
  companyName?: string
  companyLogoUrl?: string
}
interface EmailTemplateProps {
  data: RequestData
}

const EmailTemplate: React.FC<EmailTemplateProps> = ({ data }) => {
  const applicantName = data.applicantName
  const description = data.reason
  const attachments = data.attachments || []
  const companyName = data.companyName || 'Your Company'
  const companyLogoUrl = data.companyLogoUrl

  const textColor = '#111322'
  const { t } = useTranslation()

  return (
    <div
      style={{
        fontFamily: 'Arial, sans-serif',
        maxWidth: '600px',
        margin: 'auto',
        padding: '20px',
        border: '1px solid #eee',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
        borderRadius:"8px"
      }}
    >
      {/* Company Logo */}
      {companyLogoUrl && (
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <img
            src={companyLogoUrl}
            alt={`${companyName} Logo`}
            style={{
              maxHeight: '60px',
              objectFit: 'contain',
              margin: '0 auto',
            }}
          />
        </div>
      )}

      {/* Applicant Name */}
      <p style={{ fontSize: '14px', color: textColor }}>
        <strong>{applicantName}</strong>
      </p>
      <p
        style={{
          fontSize: '14px',
          lineHeight: '1.6',
          color: textColor,
          margin: '12px',
        }}
      >
        {description}
      </p>

      {/* Attachments */}
      {attachments.length > 0 && (
        <div style={{ marginTop: '20px' }}>
          <h3 style={{ fontSize: '14px', color: textColor }}>
            <strong>{t("common.attachments")}:</strong>
          </h3>
          <ul style={{ listStyle: 'none', paddingLeft: 0, marginTop: '10px' }}>
            {attachments.map((file, index) => (
              <li
                key={index}
                style={{
                  fontSize: '14px',
                  color: textColor,
                  display: 'flex',
                  alignItems: 'center',
                  marginBottom: '8px',
                }}
              >
                {/* File icon */}
                <span
                  style={{
                    display: 'inline-block',
                    width: '20px',
                    height: '20px',
                    marginRight: '8px',
                    backgroundColor: '#eee',
                    borderRadius: '4px',
                    textAlign: 'center',
                    lineHeight: '20px',
                    fontWeight: 'bold',
                    color: textColor,
                    fontSize: '12px',
                  }}
                >
                  📄
                </span>
                <span style={{ color: '#0077CC' }}>{file}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Company Name */}
      <div style={{ marginTop: '30px' }}>
        <p style={{ fontSize: '14px', color: textColor }}>Best Regards</p>
        <p style={{ fontSize: '14px', fontWeight: 'bold', color: textColor }}>
          {companyName}
        </p>
      </div>
    </div>
  )
}

export default EmailTemplate
