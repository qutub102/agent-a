-- ============================================================================
-- Application Portfolio Management (APM) — Sample Seed Data Script
-- Run after 01_create_tables.sql to test all personas, statuses, missing info,
-- implementation partners, verifications, and portfolio percentage analytics.
-- ============================================================================

USE [apm_db];
GO

-- 1. Seed Roles
IF NOT EXISTS (SELECT 1 FROM dbo.roles WHERE name = N'APM_Admin')
    INSERT INTO dbo.roles (name) VALUES (N'APM_Admin');
IF NOT EXISTS (SELECT 1 FROM dbo.roles WHERE name = N'Application_Portfolio_Manager')
    INSERT INTO dbo.roles (name) VALUES (N'Application_Portfolio_Manager');
IF NOT EXISTS (SELECT 1 FROM dbo.roles WHERE name = N'IT_Head')
    INSERT INTO dbo.roles (name) VALUES (N'IT_Head');
GO

-- 2. Seed Users
DECLARE @AdminRoleId INT = (SELECT id FROM dbo.roles WHERE name = N'APM_Admin');
DECLARE @ManagerRoleId INT = (SELECT id FROM dbo.roles WHERE name = N'Application_Portfolio_Manager');
DECLARE @ITHeadRoleId INT = (SELECT id FROM dbo.roles WHERE name = N'IT_Head');

IF NOT EXISTS (SELECT 1 FROM dbo.users WHERE email = N'ananya.sharma@enterprise.com')
    INSERT INTO dbo.users (name, email, role_id, department, is_active)
    VALUES (N'Ananya Sharma', N'ananya.sharma@enterprise.com', @AdminRoleId, N'Enterprise Architecture & Governance', 1);

IF NOT EXISTS (SELECT 1 FROM dbo.users WHERE email = N'vikram.mehta@enterprise.com')
    INSERT INTO dbo.users (name, email, role_id, department, is_active)
    VALUES (N'Vikram Mehta', N'vikram.mehta@enterprise.com', @ITHeadRoleId, N'Information Technology', 1);

IF NOT EXISTS (SELECT 1 FROM dbo.users WHERE email = N'priya.nair@enterprise.com')
    INSERT INTO dbo.users (name, email, role_id, department, is_active)
    VALUES (N'Priya Nair', N'priya.nair@enterprise.com', @ManagerRoleId, N'Retail Banking', 1);

IF NOT EXISTS (SELECT 1 FROM dbo.users WHERE email = N'rohit.kapoor@enterprise.com')
    INSERT INTO dbo.users (name, email, role_id, department, is_active)
    VALUES (N'Rohit Kapoor', N'rohit.kapoor@enterprise.com', @ManagerRoleId, N'Human Resources', 1);
GO

-- 2b. Seed Business Departments
SET IDENTITY_INSERT dbo.business_department ON;

IF NOT EXISTS (SELECT 1 FROM dbo.business_department WHERE DepartmentId = 101 OR DepartmentName = N'Retail Banking')
    INSERT INTO dbo.business_department (DepartmentId, DepartmentName, IsActive)
    VALUES (101, N'Retail Banking', 1);

IF NOT EXISTS (SELECT 1 FROM dbo.business_department WHERE DepartmentId = 202 OR DepartmentName = N'Human Resources')
    INSERT INTO dbo.business_department (DepartmentId, DepartmentName, IsActive)
    VALUES (202, N'Human Resources', 1);

IF NOT EXISTS (SELECT 1 FROM dbo.business_department WHERE DepartmentId = 203 OR DepartmentName = N'Brand and Marketing')
    INSERT INTO dbo.business_department (DepartmentId, DepartmentName, IsActive)
    VALUES (203, N'Brand and Marketing', 1);

IF NOT EXISTS (SELECT 1 FROM dbo.business_department WHERE DepartmentId = 204 OR DepartmentName = N'Group Digital')
    INSERT INTO dbo.business_department (DepartmentId, DepartmentName, IsActive)
    VALUES (204, N'Group Digital', 1);

IF NOT EXISTS (SELECT 1 FROM dbo.business_department WHERE DepartmentId = 205 OR DepartmentName = N'Finance and Treasury')
    INSERT INTO dbo.business_department (DepartmentId, DepartmentName, IsActive)
    VALUES (205, N'Finance and Treasury', 1);

SET IDENTITY_INSERT dbo.business_department OFF;
GO

-- 3. Seed Applications (application_form_details)
-- Includes:
--   - Fully up-to-date Submitted apps
--   - Submitted apps with missing fields (NULLs)
--   - Draft apps (yet to be submitted)
--   - Multiple owners in application_business_owners
--   - React stack and other tech stacks
--   - Recent vs older created_at dates for IT Head analytics

IF NOT EXISTS (SELECT 1 FROM dbo.application_form_details WHERE request_id = N'REQ-APM-1001')
INSERT INTO dbo.application_form_details (
    request_id, status, current_step, application_name, application_description,
    application_criticality, application_status, application_url, user_base,
    owning_business, application_business_owners, hosting_platform, application_type,
    application_technology, mfa_status, mfa_method, mfa_reason,
    personal_data_processing, accessible_over_internet, application_developed_by,
    last_dpdp_assessment_date, nda_with_partners, submitted_at, created_at, updated_at,
    owner_email, owner_name, DepartmentId, sso_enabled
) VALUES (
    N'REQ-APM-1001', N'Submitted', N'Completed', N'Customer 360 Portal',
    N'Unified customer relationship and service portal for retail banking advisors.',
    N'Critical', N'Live', N'https://c360.enterprise.com', N'15,000+ Internal & Branch Users',
    N'Retail Banking', N'Priya Nair (priya.nair@enterprise.com), Arjun Verma (arjun.verma@enterprise.com)',
    N'Azure', N'Web Application', N'React, Node.js, SQL Server',
    N'Implemented', N'Authenticate via Authenticator App', NULL,
    N'Yes', N'Yes', N'Third-party',
    N'2026-10-15', N'Yes', DATEADD(DAY, -25, SYSDATETIMEOFFSET()), DATEADD(DAY, -30, SYSDATETIMEOFFSET()), DATEADD(DAY, -25, SYSDATETIMEOFFSET()),
    N'priya.nair@enterprise.com', N'Priya Nair', 101, N'Enabled'
);

IF NOT EXISTS (SELECT 1 FROM dbo.application_form_details WHERE request_id = N'REQ-APM-1002')
INSERT INTO dbo.application_form_details (
    request_id, status, current_step, application_name, application_description,
    application_criticality, application_status, application_url, user_base,
    owning_business, application_business_owners, hosting_platform, application_type,
    application_technology, mfa_status, mfa_method, mfa_reason,
    personal_data_processing, accessible_over_internet, application_developed_by,
    last_dpdp_assessment_date, nda_with_partners, submitted_at, created_at, updated_at,
    owner_email, owner_name, DepartmentId, sso_enabled
) VALUES (
    N'REQ-APM-1002', N'Submitted', N'Completed', N'Wealth Advisory Suite',
    N'Portfolio analytics and advisory dashboard for wealth managers.',
    N'High', N'Live', N'https://wealth.enterprise.com', N'2,500 Advisors',
    N'Retail Banking', N'Priya Nair (priya.nair@enterprise.com)',
    N'Azure', N'Web Application', N'React, TypeScript, .NET 8',
    N'Implemented', NULL, NULL,
    N'Yes', N'No', N'Third-party',
    NULL, N'Yes', DATEADD(DAY, -5, SYSDATETIMEOFFSET()), DATEADD(DAY, -6, SYSDATETIMEOFFSET()), DATEADD(DAY, -5, SYSDATETIMEOFFSET()),
    N'priya.nair@enterprise.com', N'Priya Nair', 101, N'Enabled'
);

IF NOT EXISTS (SELECT 1 FROM dbo.application_form_details WHERE request_id = N'REQ-APM-1003')
INSERT INTO dbo.application_form_details (
    request_id, status, current_step, application_name, application_description,
    application_criticality, application_status, application_url, user_base,
    owning_business, application_business_owners, hosting_platform, application_type,
    application_technology, mfa_status, mfa_method, mfa_reason,
    personal_data_processing, accessible_over_internet, application_developed_by,
    last_dpdp_assessment_date, nda_with_partners, submitted_at, created_at, updated_at,
    owner_email, owner_name, DepartmentId, sso_enabled
) VALUES (
    N'REQ-APM-1003', N'Submitted', N'Completed', N'PeopleHub HRMS',
    N'Enterprise employee onboarding, payroll integration, and leave management platform.',
    N'Critical', N'Live', N'https://peoplehub.enterprise.com', N'28,000 Employees',
    N'Human Resources', N'Rohit Kapoor (rohit.kapoor@enterprise.com)',
    N'AWS', N'Standalone Product', N'Java Spring Boot, Angular, PostgreSQL',
    N'Implemented', N'Security Question', NULL,
    N'Yes', N'Yes', N'Third-party',
    N'2026-11-02', N'Yes', DATEADD(DAY, -12, SYSDATETIMEOFFSET()), DATEADD(DAY, -14, SYSDATETIMEOFFSET()), DATEADD(DAY, -12, SYSDATETIMEOFFSET()),
    N'rohit.kapoor@enterprise.com', N'Rohit Kapoor', 202, N'Enabled'
);

IF NOT EXISTS (SELECT 1 FROM dbo.application_form_details WHERE request_id = N'REQ-APM-1004')
INSERT INTO dbo.application_form_details (
    request_id, status, current_step, application_name, application_description,
    application_criticality, application_status, application_url, user_base,
    owning_business, application_business_owners, hosting_platform, application_type,
    application_technology, mfa_status, mfa_method, mfa_reason,
    personal_data_processing, accessible_over_internet, application_developed_by,
    last_dpdp_assessment_date, nda_with_partners, submitted_at, created_at, updated_at,
    owner_email, owner_name, DepartmentId, sso_enabled
) VALUES (
    N'REQ-APM-1004', N'Submitted', N'Completed', N'Campus Talent Connect',
    N'University hiring and interview scheduling portal.',
    N'Medium', N'Live', NULL, N'450 Recruiters',
    N'Human Resources', N'Rohit Kapoor (rohit.kapoor@enterprise.com), Priya Nair (priya.nair@enterprise.com)',
    N'On-Prem', N'Mobile Application', N'React, Python FastAPI',
    N'Not Implemented', NULL, NULL,
    NULL, N'Yes', N'In-house',
    NULL, NULL, DATEADD(DAY, -3, SYSDATETIMEOFFSET()), DATEADD(DAY, -4, SYSDATETIMEOFFSET()), DATEADD(DAY, -3, SYSDATETIMEOFFSET()),
    N'rohit.kapoor@enterprise.com', N'Rohit Kapoor', 202, NULL
);

IF NOT EXISTS (SELECT 1 FROM dbo.application_form_details WHERE request_id = N'REQ-APM-1005')
INSERT INTO dbo.application_form_details (
    request_id, status, current_step, application_name, application_description,
    application_criticality, application_status, application_url, user_base,
    owning_business, application_business_owners, hosting_platform, application_type,
    application_technology, mfa_status, mfa_method, mfa_reason,
    personal_data_processing, accessible_over_internet, application_developed_by,
    last_dpdp_assessment_date, nda_with_partners, submitted_at, created_at, updated_at,
    owner_email, owner_name, DepartmentId, sso_enabled
) VALUES (
    N'REQ-APM-1005', N'Draft', N'Step 2 - Architecture', N'Treasury Liquidity Tracker',
    N'Real-time intraday cashflow and liquidity forecasting application.',
    N'High', N'Under Construction', NULL, NULL,
    N'Retail Banking', N'Priya Nair (priya.nair@enterprise.com)',
    N'Azure', N'Web Application', N'React, Go',
    N'Not Applicable', NULL, NULL,
    N'No', N'No', N'Third-party',
    NULL, N'Yes', NULL, DATEADD(DAY, -2, SYSDATETIMEOFFSET()), DATEADD(DAY, -1, SYSDATETIMEOFFSET()),
    N'priya.nair@enterprise.com', N'Priya Nair', 101, N'Not Enabled'
);

IF NOT EXISTS (SELECT 1 FROM dbo.application_form_details WHERE request_id = N'REQ-APM-1006')
INSERT INTO dbo.application_form_details (
    request_id, status, current_step, application_name, application_description,
    application_criticality, application_status, application_url, user_base,
    owning_business, application_business_owners, hosting_platform, application_type,
    application_technology, mfa_status, mfa_method, mfa_reason,
    personal_data_processing, accessible_over_internet, application_developed_by,
    last_dpdp_assessment_date, nda_with_partners, submitted_at, created_at, updated_at,
    owner_email, owner_name, DepartmentId, sso_enabled
) VALUES (
    N'REQ-APM-1006', N'Draft', N'Step 1 - General Info', N'Employee Pulse Survey',
    NULL,
    N'Low', N'On Hold', NULL, NULL,
    N'Human Resources', N'Rohit Kapoor (rohit.kapoor@enterprise.com)',
    NULL, N'Web Application', NULL,
    NULL, NULL, NULL,
    NULL, NULL, N'In-house',
    NULL, NULL, NULL, DATEADD(DAY, -1, SYSDATETIMEOFFSET()), DATEADD(DAY, -1, SYSDATETIMEOFFSET()),
    N'rohit.kapoor@enterprise.com', N'Rohit Kapoor', 202, N'Not Applicable'
);

IF NOT EXISTS (SELECT 1 FROM dbo.application_form_details WHERE request_id = N'REQ-APM-1007')
INSERT INTO dbo.application_form_details (
    request_id, status, current_step, application_name, application_description,
    application_criticality, application_status, application_url, user_base,
    owning_business, application_business_owners, hosting_platform, application_type,
    application_technology, mfa_status, mfa_method, mfa_reason,
    personal_data_processing, accessible_over_internet, application_developed_by,
    last_dpdp_assessment_date, nda_with_partners, submitted_at, created_at, updated_at,
    owner_email, owner_name, DepartmentId, sso_enabled
) VALUES (
    N'REQ-APM-1007', N'Submitted', N'Completed', N'Brand Asset Hub',
    N'Centralized digital brand guidelines, campaign assets, and media approval portal.',
    N'Medium', N'Live', N'https://brandhub.enterprise.com', N'1,200 Marketing Users',
    N'Brand and Marketing', N'Priya Nair (priya.nair@enterprise.com)',
    N'Azure', N'Web Application', N'React, Next.js, Node.js',
    N'Implemented', N'Authenticate via Authenticator App', NULL,
    N'No', N'Yes', N'Third-party',
    N'2026-11-10', N'Yes', DATEADD(DAY, -8, SYSDATETIMEOFFSET()), DATEADD(DAY, -10, SYSDATETIMEOFFSET()), DATEADD(DAY, -8, SYSDATETIMEOFFSET()),
    N'priya.nair@enterprise.com', N'Priya Nair', 203, N'Enabled'
);

IF NOT EXISTS (SELECT 1 FROM dbo.application_form_details WHERE request_id = N'REQ-APM-1008')
INSERT INTO dbo.application_form_details (
    request_id, status, current_step, application_name, application_description,
    application_criticality, application_status, application_url, user_base,
    owning_business, application_business_owners, hosting_platform, application_type,
    application_technology, mfa_status, mfa_method, mfa_reason,
    personal_data_processing, accessible_over_internet, application_developed_by,
    last_dpdp_assessment_date, nda_with_partners, submitted_at, created_at, updated_at,
    owner_email, owner_name, DepartmentId, sso_enabled
) VALUES (
    N'REQ-APM-1008', N'Submitted', N'Completed', N'OmniChannel Digital Banking',
    N'Customer-facing digital banking web and mobile experience platform.',
    N'Critical', N'Live', N'https://digital.enterprise.com', N'250,000+ Customers',
    N'Group Digital', N'Priya Nair (priya.nair@enterprise.com), Rohit Kapoor (rohit.kapoor@enterprise.com)',
    N'AWS', N'Mobile Application', N'React Native, Java Spring Boot, PostgreSQL',
    N'Implemented', N'Authenticate via Authenticator App', NULL,
    N'Yes', N'Yes', N'In-house',
    N'2026-11-20', N'Yes', DATEADD(DAY, -2, SYSDATETIMEOFFSET()), DATEADD(DAY, -3, SYSDATETIMEOFFSET()), DATEADD(DAY, -2, SYSDATETIMEOFFSET()),
    N'priya.nair@enterprise.com', N'Priya Nair', 204, N'Enabled'
);
GO

-- 4. Seed Implementation Partners / Developers
IF NOT EXISTS (SELECT 1 FROM dbo.application_implementation_partners WHERE request_id = N'REQ-APM-1001' AND email_address = N'rahul.desai@tcs.com')
INSERT INTO dbo.application_implementation_partners (request_id, name, company, email_address)
VALUES
    (N'REQ-APM-1001', N'Rahul Desai', N'TCS', N'rahul.desai@tcs.com'),
    (N'REQ-APM-1001', N'Sneha Iyer', N'TCS', N'sneha.iyer@tcs.com'),
    (N'REQ-APM-1002', N'Rahul Desai', N'TCS', N'rahul.desai@tcs.com'),
    (N'REQ-APM-1003', N'Karan Malhotra', N'Infosys', N'karan.malhotra@infosys.com'),
    (N'REQ-APM-1005', N'Rahul Desai', N'TCS', N'rahul.desai@tcs.com'),
    (N'REQ-APM-1005', N'Meera Krishnan', N'Accenture', N'meera.krishnan@accenture.com');
GO

-- 5. Seed Application Verifications (APM_Admin only!)
IF NOT EXISTS (SELECT 1 FROM dbo.application_verifications WHERE request_id = N'VER-2026-001')
INSERT INTO dbo.application_verifications (
    request_id, application_name, source_of_email, intent_of_email, description_of_email,
    selected_business_owner_name, selected_business_owner_email, status,
    verified_by_admin_email, rejection_reason, action_taken_at, matched_application_request_id,
    application_description, application_criticality, application_status, owning_business, hosting_platform,
    application_type, application_technology, mfa_status, mfa_method, application_developed_by, sso_enabled
) VALUES
(
    N'VER-2026-001', N'Wealth Advisory Suite', N'priya.nair@enterprise.com', N'Update Application',
    N'Requesting to update MFA method and DPDP assessment date for Wealth Advisory Suite.',
    N'Priya Nair', N'priya.nair@enterprise.com', N'Pending',
    NULL, NULL, NULL, N'REQ-APM-1002',
    N'Portfolio analytics and advisory dashboard for wealth managers.', N'High', N'Live', N'Retail Banking', N'Azure',
    N'Web Application', N'React, TypeScript, .NET 8', N'Implemented', N'Authenticate via Authenticator App', N'Third-party', N'Enabled'
),
(
    N'VER-2026-002', N'Vendor Risk Monitor', N'ops-intake@tcs.com', N'New Onboarding',
    N'Onboarding request for new third-party vendor risk monitoring tool.',
    N'Priya Nair', N'priya.nair@enterprise.com', N'Pending',
    NULL, NULL, NULL, NULL,
    N'Monitors vendor SOC2 and security compliance.', N'High', N'Under Construction', N'Retail Banking', N'Azure',
    N'Web Application', N'React, Python', N'Not Implemented', NULL, N'Third-party', N'Not Enabled'
),
(
    N'VER-2026-003', N'Legacy Payroll Archiver', N'rohit.kapoor@enterprise.com', N'New Onboarding',
    N'Submission for legacy payroll cold archive utility.',
    N'Rohit Kapoor', N'rohit.kapoor@enterprise.com', N'Rejected',
    N'ananya.sharma@enterprise.com', N'Missing security architecture approval and NDA confirmation.', DATEADD(DAY, -7, SYSDATETIMEOFFSET()), NULL,
    N'Archive reader for historical payroll records.', N'Low', N'Decommissioned', N'Human Resources', N'On-Prem',
    N'Standalone Product', N'Java 8', N'Not Applicable', NULL, N'In-house', N'Not Applicable'
),
(
    N'VER-2026-004', N'Customer 360 Portal', N'priya.nair@enterprise.com', N'Update Application',
    N'Annual DPDP assessment date and MFA verification update.',
    N'Priya Nair', N'priya.nair@enterprise.com', N'Verified',
    N'ananya.sharma@enterprise.com', NULL, DATEADD(DAY, -25, SYSDATETIMEOFFSET()), N'REQ-APM-1001',
    N'Unified customer relationship and service portal for retail banking advisors.', N'Critical', N'Live', N'Retail Banking', N'Azure',
    N'Web Application', N'React, Node.js, SQL Server', N'Implemented', N'Authenticate via Authenticator App', N'Third-party', N'Enabled'
);
GO

-- 6. Seed Application Documents & API Inventory Uploads
DECLARE @App1Id INT = (SELECT id FROM dbo.application_form_details WHERE request_id = N'REQ-APM-1001');
DECLARE @App3Id INT = (SELECT id FROM dbo.application_form_details WHERE request_id = N'REQ-APM-1003');
DECLARE @PriyaId INT = (SELECT id FROM dbo.users WHERE email = N'priya.nair@enterprise.com');
DECLARE @RohitId INT = (SELECT id FROM dbo.users WHERE email = N'rohit.kapoor@enterprise.com');

IF @App1Id IS NOT NULL AND @PriyaId IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM dbo.application_documents WHERE application_id = @App1Id AND original_file_name = N'C360_Architecture_Diagram.pdf')
BEGIN
    INSERT INTO dbo.application_documents (
        application_id, original_file_name, blob_name, container_name, content_type, file_size,
        uploaded_by_user_id, uploaded_by_email, is_deleting
    ) VALUES (
        @App1Id, N'C360_Architecture_Diagram.pdf', N'apps/REQ-APM-1001/C360_Architecture_Diagram.pdf',
        N'apm-documents', N'application/pdf', 2457600, @PriyaId, N'priya.nair@enterprise.com', 0
    );

    INSERT INTO dbo.api_inventory_upload (
        application_id, original_file_name, blob_name, container_name, content_type, file_size,
        uploaded_by_user_id, uploaded_by_email
    ) VALUES (
        @App1Id, N'C360_OpenAPI_Spec_v2.xlsx', N'api-specs/REQ-APM-1001/C360_OpenAPI_Spec_v2.xlsx',
        N'apm-api-inventory', N'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 184320, @PriyaId, N'priya.nair@enterprise.com'
    );
END

IF @App3Id IS NOT NULL AND @RohitId IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM dbo.application_documents WHERE application_id = @App3Id AND original_file_name = N'PeopleHub_DPDP_Report.pdf')
BEGIN
    INSERT INTO dbo.application_documents (
        application_id, original_file_name, blob_name, container_name, content_type, file_size,
        uploaded_by_user_id, uploaded_by_email, is_deleting
    ) VALUES (
        @App3Id, N'PeopleHub_DPDP_Report.pdf', N'apps/REQ-APM-1003/PeopleHub_DPDP_Report.pdf',
        N'apm-documents', N'application/pdf', 1024000, @RohitId, N'rohit.kapoor@enterprise.com', 0
    );
END
GO
