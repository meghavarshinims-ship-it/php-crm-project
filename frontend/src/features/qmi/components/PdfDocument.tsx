// src/components/PropertyPdf.tsx
import React from 'react'
import {
  Document,
  Page,
  View,
  Text,
  StyleSheet,
  Image,
} from '@react-pdf/renderer'

// Add proper type definitions
interface FloorPlan {
  label: string
  imageUrl: string
}

interface PropertyData {
  title: string
  imageLogoUrl: string
  skadLogoUrl: string
  address: string
  price: string
  lotNumber: string
  totalSqFt: string
  finishedSqFt: string
  style: string
  garages: string
  homeDesign: string
  bedBath: string
  status: string
  mls: string
  mainImage: string
  avatar?: string
  floorPlans?: FloorPlan[]
}

const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontFamily: 'Helvetica',
    backgroundColor: '#fff',
    position: 'relative',
  },
  headerLogo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 15,
  },
  logo: {
    width: 100,
    height: 40,
    objectFit: 'contain' as const,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold' as const,
    marginBottom: 2,
    maxWidth: 250,
  },
  address: {
    fontSize: 12,
    color: '#000',
    marginBottom: 12,
  },
  image: {
    width: '100%',
    height: 300,
    objectFit: 'cover' as const,
    borderRadius: 4,
    marginBottom: 12,
  },
  table: {
    width: '100%',
  },
  tableRow: {
    flexDirection: 'row' as const,
    gap: 10,
    marginBottom: 10,
  },
  tableCol: {
    width: '25%',
    padding: 6,
    borderRadius: 4,
    backgroundColor: '#F9F9FF',
  },
  tableCellLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: 500,
  },
  tableCellValue: {
    fontSize: 12,
    fontWeight: 'bold' as const,
    color: '#111322',
    marginTop: 2,
  },
  tableCellPrice: {
    fontSize: 36,
    fontWeight: 'bold' as const,
    color: '#444CE7',
    marginTop: 2,
  },
  floorTitle: {
    fontSize: 16,
    fontWeight: 'bold' as const,
    marginBottom: 2,
    color: '#2563eb',
    textAlign: 'center' as const,
  },
  floorPlanImage: {
    width: '100%',
    height: 200,
    objectFit: 'contain' as const,
    marginBottom: 10,
  },
  footer: {
    position: 'absolute' as const,
    bottom: 30,
    left: 30,
    right: 30,
    backgroundColor: '#F9F9FF',
    padding: 20,
  },
  logoContainer: {
    flexDirection: 'row' as const,
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  companyName: {
    fontSize: 14,
    fontWeight: 600,
    color: '#000',
  },
  website: {
    fontSize: 10,
    color: '#64748B',
  },
  disclaimerText: {
    fontSize: 7,
    color: '#000',
    textAlign: 'center' as const,
    marginTop: 10,
  },
})

// Create a typed component
const PropertyPdf: React.FC<{ data: PropertyData }> = ({ data }) => {
  return (
    <Document>
      {/* Cover Page */}
      <Page size='A4' style={styles.page}>
        <View style={styles.headerLogo}>
          <View>
            <Text style={styles.title}>{data.title}</Text>
            <Text style={styles.address}>{data.address}</Text>
          </View>
          <View>
            <Image src={data.imageLogoUrl} style={styles.logo} />
          </View>
        </View>

        <Image src={data.mainImage} style={styles.image} />

        <View style={{ marginBottom: 30 }}>
          <Text style={styles.tableCellLabel}>Price</Text>
          <Text style={styles.tableCellPrice}>{data.price}</Text>
        </View>

        <View style={styles.table}>
          <View style={styles.tableRow}>
            <View style={styles.tableCol}>
              <Text style={styles.tableCellLabel}>Lot Number</Text>
              <Text style={styles.tableCellValue}>{data.lotNumber}</Text>
            </View>
            <View style={styles.tableCol}>
              <Text style={styles.tableCellLabel}>Total Sq Ft</Text>
              <Text style={styles.tableCellValue}>{data.totalSqFt}</Text>
            </View>
            <View style={styles.tableCol}>
              <Text style={styles.tableCellLabel}>Finished Sq Ft</Text>
              <Text style={styles.tableCellValue}>{data.finishedSqFt}</Text>
            </View>
            <View style={styles.tableCol}>
              <Text style={styles.tableCellLabel}>Style</Text>
              <Text style={styles.tableCellValue}>{data.style}</Text>
            </View>
          </View>

          <View style={styles.tableRow}>
            <View style={styles.tableCol}>
              <Text style={styles.tableCellLabel}>Garages</Text>
              <Text style={styles.tableCellValue}>{data.garages}</Text>
            </View>
            <View style={styles.tableCol}>
              <Text style={styles.tableCellLabel}>Home Design</Text>
              <Text style={styles.tableCellValue}>{data.homeDesign}</Text>
            </View>
            <View style={styles.tableCol}>
              <Text style={styles.tableCellLabel}>Bed/Bath</Text>
              <Text style={styles.tableCellValue}>{data.bedBath}</Text>
            </View>
            <View style={styles.tableCol}>
              <Text style={styles.tableCellLabel}>Status</Text>
              <Text style={styles.tableCellValue}>{data.status}</Text>
            </View>
          </View>

          <View style={styles.tableRow}>
            <View style={styles.tableCol}>
              <Text style={styles.tableCellLabel}>MLS#</Text>
              <Text style={styles.tableCellValue}>{data.mls}</Text>
            </View>
            <View style={styles.tableCol}>
              <Text style={styles.tableCellLabel}>Status</Text>
              <Text style={styles.tableCellValue}>{data.status}</Text>
            </View>
            <View style={styles.tableCol}></View>
            <View style={styles.tableCol}></View>
          </View>
        </View>

        <View style={styles.footer}>
          <View style={styles.logoContainer}>
            <Image src={data.skadLogoUrl} style={styles.logo} />
            <View>
              <Text style={styles.companyName}>SKAD IT Solutions</Text>
              <Text style={styles.website}>skaditsolutions.com</Text>
            </View>
          </View>
          <Text style={styles.disclaimerText}>
            *This is an estimate only. This will change based on the buyer,
            interest rate and mortgage term. Does not include closing costs,
            mortgage insurance and property taxes. *Information is reliable, but
            not guaranteed. Buyer to verify all information.
          </Text>
        </View>
      </Page>

      {/* Floor Plans Page */}
      <Page style={styles.page}>
        <View style={styles.headerLogo}>
          <View>
            <Text style={styles.title}>Floor Plans</Text>
          </View>
          <View>
            <Image src={data.imageLogoUrl} style={styles.logo} />
          </View>
        </View>

        {(data.floorPlans ?? []).map((plan, index) => (
          <View
            key={index}
            style={{ marginBottom: 20 /* , breakInside: 'avoid' as const  */ }}
          >
            <Text style={styles.floorTitle}>{plan.label}</Text>
            {plan.imageUrl && (
              <Image src={plan.imageUrl} style={styles.floorPlanImage} />
            )}
          </View>
        ))}

        <View style={styles.footer}>
          <View style={styles.logoContainer}>
            <Image src={data.skadLogoUrl} style={styles.logo} />
            <View>
              <Text style={styles.companyName}>SKAD IT Solutions</Text>
              <Text style={styles.website}>skaditsolutions.com</Text>
            </View>
          </View>
          <Text style={styles.disclaimerText}>
            *This is an estimate only. This will change based on the buyer,
            interest rate and mortgage term. Does not include closing costs,
            mortgage insurance and property taxes. *Information is reliable, but
            not guaranteed. Buyer to verify all information.
          </Text>
        </View>
      </Page>
    </Document>
  )
}

export default PropertyPdf
