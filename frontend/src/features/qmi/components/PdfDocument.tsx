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

interface FloorPlan {
  label: string // e.g., "Main Floor" or "Second Floor"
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
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 15,
  },
  floorPlanImageLogo: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 15,
  },
  logo: { width: 100, height: 40, objectFit: 'contain' },
  title: { fontSize: 32, fontWeight: 'bold', marginBottom: 2, maxWidth: 250 },
  address: { fontSize: 12, color: '#000', marginBottom: 12 },
  image: {
    width: '100%',
    height: 300,
    objectFit: 'cover',
    borderRadius: 4,
    marginBottom: 12,
  },

  // Table styles
  table: {
    width: '100%',
  },
  headerLogo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 15,
  },
  tableRow: {
    flexDirection: 'row',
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
    fontWeight: 'bold',
    color: '#111322',
    marginTop: 2,
  },
  tableCellPrice: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#444CE7',
    marginTop: 2,
  },
  floorTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 2,
    color: '#2563eb',
    textAlign: 'center',
  },
  floorPlanImage: {
    width: '100%',
    height: 200,
    objectFit: 'contain',
    marginBottom: 10,
  },
  footer: {
    position: 'absolute',
    height: 100,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#F9F9FF',
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    // Logo text stack
  },
  contactInfo: {
    padding: 20,
  },
  skadLogoContainer: {
    paddingLeft: 20,
  },
  companyName: {
    fontSize: 14,
    fontWeight: 600,
    color: '#000',
  },
  website: {
    fontSize: 10,
    color: '#64748B', // A muted blue/gray for the link
  },
  disclaimerText: {
    fontSize: 7,
    color: '#000',
    textAlign: 'center',
    marginLeft: 30,
    marginRight: 30,
    marginTop: -12,
  },
})

const PropertyPdf: React.FC<{ data: PropertyData }> = ({ data }) => (
  <Document>
    {/* Cover Page */}
    <Page size='A4' style={styles.page}>
      <View style={styles.headerLogo}>
        {/* Left: Title and Address */}
        <View>
          <Text style={styles.title}>{data.title}</Text>
          <Text style={styles.address}>{data.address}</Text>
        </View>

        {/* Right: Logo */}
        <View>
          <Image src={data.imageLogoUrl} style={styles.logo} />
        </View>
      </View>

      <Image src={data.mainImage} style={styles.image} />
      <View style={{ marginBottom: 30 }}>
        <Text style={styles.tableCellLabel}>Price</Text>
        <Text style={styles.tableCellPrice}>{data.price}</Text>
      </View>
      {/* Table */}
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
          {/* empty cols to keep table grid balanced */}
          <View style={styles.tableCol}>
            <Text style={styles.tableCellLabel}>Status</Text>
             <Text style={styles.tableCellValue}>{data.status}</Text>
          </View>
        </View>
      </View>
    </Page>

    {/* Single Page for Floor Plans */}
    <Page style={styles.page}>
      <View style={styles.floorPlanImageLogo}>
        <Image src={data.imageLogoUrl} style={styles.logo} />
      </View>

      {(data.floorPlans ?? []).map((plan, index) => (
        <View key={index} style={{ marginBottom: 20 }}>
          <Text style={styles.floorTitle}>{plan.label}</Text>
          {plan.imageUrl && (
            <Image src={plan.imageUrl} style={styles.floorPlanImage} />
          )}
        </View>
      ))}
    </Page>

    <View>
      <View style={styles.footer}>
        <View style={styles.logoContainer}>
          <View style={styles.skadLogoContainer}>
            <Image src={data.skadLogoUrl} style={styles.logo} />
          </View>
          <View style={styles.contactInfo}>
            <Text style={styles.companyName}>SKAD IT Solutions</Text>
            <Text style={styles.website}>skaditsolutions.com</Text>
          </View>
        </View>
        <View>
          <Text style={styles.disclaimerText}>
            *This is an estimate only. This will change based on the buyer,
            interest rate and mortgage term. Does not include closing costs,
            mortgage insurance and property taxes. *Information is reliable, but
            not guaranteed. Buyer to verify all information.
          </Text>
        </View>
      </View>
    </View>
  </Document>
)

export default PropertyPdf
