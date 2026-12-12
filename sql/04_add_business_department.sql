-- ============================================================================
-- Application Portfolio Management (APM) — Migration: business_department
-- 1. Creates dbo.business_department lookup table (PascalCase columns)
-- 2. Seeds enterprise departments (including Brand and Marketing, Group Digital)
-- 3. Links dbo.application_form_details.DepartmentId -> dbo.business_department.DepartmentId
-- 4. Seeds sample applications under Brand and Marketing and Group Digital
-- ============================================================================

USE [apm_db];
GO

-- 1. Create business_department table if it does not exist
IF OBJECT_ID(N'dbo.business_department', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.business_department (
        DepartmentId INT IDENTITY(1,1) NOT NULL,
        DepartmentName NVARCHAR(255) NOT NULL,
        IsActive BIT NOT NULL CONSTRAINT DF_bd_IsActive DEFAULT (1),
        CreatedAt DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_bd_CreatedAt DEFAULT (SYSDATETIMEOFFSET()),
        UpdatedAt DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_bd_UpdatedAt DEFAULT (SYSDATETIMEOFFSET()),
        CONSTRAINT PK_business_department PRIMARY KEY CLUSTERED (DepartmentId),
        CONSTRAINT UQ_business_department_name UNIQUE (DepartmentName)
    );
END
GO

-- 2. Seed departments (preserving existing DepartmentId values 101 and 202)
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

-- 3. Backfill DepartmentId on application_form_details where owning_business matches
UPDATE afd
SET afd.DepartmentId = bd.DepartmentId
FROM dbo.application_form_details afd
INNER JOIN dbo.business_department bd
    ON LOWER(LTRIM(RTRIM(afd.owning_business))) = LOWER(LTRIM(RTRIM(bd.DepartmentName)))
WHERE afd.DepartmentId IS NULL;
GO

-- 4. Add Foreign Key constraint from application_form_details.DepartmentId -> business_department.DepartmentId
IF OBJECT_ID(N'dbo.FK_afd_business_department', N'F') IS NULL
BEGIN
    ALTER TABLE dbo.application_form_details
    ADD CONSTRAINT FK_afd_business_department FOREIGN KEY (DepartmentId)
        REFERENCES dbo.business_department(DepartmentId);
END
GO

-- 5. Seed sample applications for Brand and Marketing (203) and Group Digital (204)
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
