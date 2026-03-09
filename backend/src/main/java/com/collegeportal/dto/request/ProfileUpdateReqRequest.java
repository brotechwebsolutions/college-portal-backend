package com.collegeportal.dto.request;

import lombok.Data;

@Data
public class ProfileUpdateReqRequest {
    private String fieldName;  // name, phone, address
    private String newValue;
    // Legacy fields for backward compat
    private String phone;
    private String address;
    private String requestType;
    private String requestNotes;

    public String getFieldName() {
        if (fieldName != null) return fieldName;
        if (requestType != null) {
            return switch (requestType) {
                case "PHONE_UPDATE" -> "phone";
                case "ADDRESS_UPDATE" -> "address";
                default -> "phone";
            };
        }
        return "phone";
    }

    public String getNewValue() {
        if (newValue != null) return newValue;
        if ("ADDRESS_UPDATE".equals(requestType)) return address;
        return phone;
    }
}
