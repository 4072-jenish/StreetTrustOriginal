const axios = require('axios');

class StreetCredAPITester {
    constructor() {
        this.baseURL = 'https://streetcred-2.preview.emergentagent.com/api';
        this.testsRun = 0;
        this.testsPassed = 0;
        this.testVendorId = null;
    }

    async runTest(name, testFunction) {
        this.testsRun++;
        console.log(`\n🔍 Testing ${name}...`);
        
        try {
            const result = await testFunction();
            if (result) {
                this.testsPassed++;
                console.log(`✅ Passed - ${name}`);
                return true;
            } else {
                console.log(`❌ Failed - ${name}`);
                return false;
            }
        } catch (error) {
            console.log(`❌ Failed - ${name}: ${error.message}`);
            return false;
        }
    }

    async testHealthCheck() {
        return this.runTest('Health Check', async () => {
            const response = await axios.get(`${this.baseURL}/`);
            return response.status === 200 && response.data.message.includes('StreetCred API');
        });
    }

    async testGetStats() {
        return this.runTest('Get Statistics', async () => {
            const response = await axios.get(`${this.baseURL}/stats`);
            const data = response.data;
            return response.status === 200 && 
                   typeof data.totalVendors === 'number' &&
                   typeof data.totalSignals === 'number' &&
                   typeof data.communityPillars === 'number';
        });
    }

    async testCreateVendor() {
        return this.runTest('Create Vendor', async () => {
            const vendorData = {
                name: `Test Vendor ${Date.now()}`,
                businessType: 'Food Stall',
                location: {
                    address: 'Test Street, Test City',
                    coordinates: { lat: 40.7128, lng: -74.0060 }
                },
                phone: '+1234567890',
                description: 'Test vendor for API testing'
            };

            const response = await axios.post(`${this.baseURL}/vendors`, vendorData);
            const vendor = response.data;
            
            if (response.status === 201 && vendor.id && vendor.qrCode) {
                this.testVendorId = vendor.id;
                console.log(`   Created vendor with ID: ${vendor.id}`);
                return true;
            }
            return false;
        });
    }

    async testGetVendors() {
        return this.runTest('Get All Vendors', async () => {
            const response = await axios.get(`${this.baseURL}/vendors`);
            const data = response.data;
            return response.status === 200 && 
                   Array.isArray(data.vendors) &&
                   data.pagination &&
                   typeof data.pagination.total === 'number';
        });
    }

    async testGetVendorById() {
        if (!this.testVendorId) {
            console.log('⚠️  Skipping Get Vendor by ID - no test vendor created');
            return false;
        }

        return this.runTest('Get Vendor by ID', async () => {
            const response = await axios.get(`${this.baseURL}/vendors/${this.testVendorId}`);
            const data = response.data;
            return response.status === 200 && 
                   data.vendor && 
                   data.vendor.id === this.testVendorId &&
                   Array.isArray(data.recentSignals);
        });
    }

    async testSearchVendors() {
        return this.runTest('Search Vendors', async () => {
            const response = await axios.get(`${this.baseURL}/vendors/search?q=Test`);
            const data = response.data;
            return response.status === 200 && Array.isArray(data.vendors);
        });
    }

    async testSearchVendorsNoQuery() {
        return this.runTest('Search Vendors - No Query (Error Case)', async () => {
            try {
                await axios.get(`${this.baseURL}/vendors/search`);
                return false; // Should have failed
            } catch (error) {
                return error.response && error.response.status === 400;
            }
        });
    }

    async testAddTrustSignal() {
        if (!this.testVendorId) {
            console.log('⚠️  Skipping Add Trust Signal - no test vendor created');
            return false;
        }

        return this.runTest('Add Trust Signal', async () => {
            const signalData = {
                signalType: 'verified_purchase',
                comment: 'Great service and quality food!'
            };

            const response = await axios.post(`${this.baseURL}/vendors/${this.testVendorId}/signal`, signalData);
            const data = response.data;
            return response.status === 201 && 
                   data.signal && 
                   data.signal.vendorId === this.testVendorId &&
                   data.newTrustLevel;
        });
    }

    async testGetVendorsByType() {
        return this.runTest('Get Vendors by Business Type', async () => {
            const response = await axios.get(`${this.baseURL}/vendors/type/Food Stall`);
            const data = response.data;
            return response.status === 200 && Array.isArray(data.vendors);
        });
    }

    async testGetVendorNotFound() {
        return this.runTest('Get Non-existent Vendor (Error Case)', async () => {
            try {
                await axios.get(`${this.baseURL}/vendors/non-existent-id`);
                return false; // Should have failed
            } catch (error) {
                return error.response && error.response.status === 404;
            }
        });
    }

    async testAddSignalToNonExistentVendor() {
        return this.runTest('Add Signal to Non-existent Vendor (Error Case)', async () => {
            try {
                await axios.post(`${this.baseURL}/vendors/non-existent-id/signal`, {
                    signalType: 'verified_purchase',
                    comment: 'Test'
                });
                return false; // Should have failed
            } catch (error) {
                return error.response && error.response.status === 404;
            }
        });
    }

    async runAllTests() {
        console.log('🚀 Starting StreetCred API Tests...\n');
        console.log(`Testing against: ${this.baseURL}`);

        // Basic API tests
        await this.testHealthCheck();
        await this.testGetStats();
        
        // Vendor CRUD operations
        await this.testCreateVendor();
        await this.testGetVendors();
        await this.testGetVendorById();
        
        // Search functionality
        await this.testSearchVendors();
        await this.testSearchVendorsNoQuery();
        
        // Trust signals
        await this.testAddTrustSignal();
        
        // Filter by type
        await this.testGetVendorsByType();
        
        // Error cases
        await this.testGetVendorNotFound();
        await this.testAddSignalToNonExistentVendor();

        // Print results
        console.log(`\n📊 Test Results:`);
        console.log(`   Tests passed: ${this.testsPassed}/${this.testsRun}`);
        console.log(`   Success rate: ${Math.round((this.testsPassed / this.testsRun) * 100)}%`);
        
        if (this.testVendorId) {
            console.log(`\n🔗 Test vendor created: ${this.testVendorId}`);
            console.log(`   View at: https://streetcred-2.preview.emergentagent.com/vendor/${this.testVendorId}`);
        }

        return this.testsPassed === this.testsRun;
    }
}

// Run tests
async function main() {
    const tester = new StreetCredAPITester();
    const success = await tester.runAllTests();
    process.exit(success ? 0 : 1);
}

if (require.main === module) {
    main().catch(console.error);
}

module.exports = StreetCredAPITester;