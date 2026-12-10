import { validate } from '../../../main/utils/accessibilityValidationConfig';
import {
  ACCESSIBLE_TOILET_DESCRIPTION_MAX_LENGTH_MESSAGE,
  COURT_ACCESSIBILITY_LIFT_DOOR_WIDTH_MAX_MESSAGE,
  COURT_ACCESSIBILITY_LIFT_DOOR_WIDTH_MIN_MESSAGE,
  COURT_ACCESSIBILITY_LIFT_WEIGHT_LIMIT_MAX_MESSAGE,
  COURT_ACCESSIBILITY_LIFT_WEIGHT_LIMIT_MIN_MESSAGE,
  WELSH_ACCESSIBLE_TOILET_DESCRIPTION_MAX_LENGTH_MESSAGE,
} from '../../../main/utils/constants/messageConstants';

describe('accessibilityValidationConfig.validate', () => {
  test('returns required errors for missing core fields', () => {
    const result = validate({});

    expect(result).toEqual(
      expect.objectContaining({
        accessibleParking: ['Select whether accessible parking is available'],
        accessibleEntrance: ['Select whether there is step free access from the street to the courtrooms'],
        lift: ['Select whether a lift is available'],
        quietRoom: ['Select whether a quiet room is available'],
        accessibleToiletDescription: ['Enter a description of the accessible toilet facilities'],
        hearingEnhancementEquipment: ['Select what hearing enhancement equipment is available'],
      })
    );
  });

  test('requires lift dimensions when lift is true', () => {
    const result = validate({
      accessibleParking: true,
      accessibleEntrance: true,
      lift: true,
      quietRoom: true,
      accessibleToiletDescription: 'Ground floor',
      hearingEnhancementEquipment: 'infrared',
    });

    expect(result).toEqual(
      expect.objectContaining({
        liftDoorWidth: ['Enter the lift door width'],
        liftDoorLimit: ['Enter the lift weight limit'],
      })
    );
  });

  test('validates invalid lift numeric fields', () => {
    const result = validate({
      accessibleParking: true,
      accessibleEntrance: true,
      lift: true,
      liftDoorWidth: Number.NaN,
      liftDoorLimit: Number.NaN,
      quietRoom: true,
      accessibleToiletDescription: 'Ground floor',
      hearingEnhancementEquipment: 'infraredAndHearingLoop',
    });

    expect(result).toEqual(
      expect.objectContaining({
        liftDoorWidth: ['Lift door width must be a valid number'],
        liftDoorLimit: ['Lift weight limit must be a valid number'],
      })
    );
  });

  test('validates lift min and max ranges', () => {
    const tooSmall = validate({
      accessibleParking: true,
      accessibleEntrance: true,
      lift: true,
      liftDoorWidth: 0,
      liftDoorLimit: 0,
      quietRoom: true,
      accessibleToiletDescription: 'Ground floor',
      hearingEnhancementEquipment: 'infrared',
    });

    expect(tooSmall).toEqual(
      expect.objectContaining({
        liftDoorWidth: [COURT_ACCESSIBILITY_LIFT_DOOR_WIDTH_MIN_MESSAGE],
        liftDoorLimit: [COURT_ACCESSIBILITY_LIFT_WEIGHT_LIMIT_MIN_MESSAGE],
      })
    );

    const tooLarge = validate({
      accessibleParking: true,
      accessibleEntrance: true,
      lift: true,
      liftDoorWidth: 1001,
      liftDoorLimit: 10001,
      quietRoom: true,
      accessibleToiletDescription: 'Ground floor',
      hearingEnhancementEquipment: 'infrared',
    });

    expect(tooLarge).toEqual(
      expect.objectContaining({
        liftDoorWidth: [COURT_ACCESSIBILITY_LIFT_DOOR_WIDTH_MAX_MESSAGE],
        liftDoorLimit: [COURT_ACCESSIBILITY_LIFT_WEIGHT_LIMIT_MAX_MESSAGE],
      })
    );
  });

  test('validates phone requirements and formats', () => {
    const result = validate({
      accessibleParking: true,
      accessibleParkingPhoneNumber: 'abc',
      accessibleEntrance: false,
      accessibleEntrancePhoneNumber: '',
      lift: true,
      quietRoom: true,
      accessibleToiletDescription: 'Ground floor',
      hearingEnhancementEquipment: 'hearingLoop',
    });

    expect(result).toEqual(
      expect.objectContaining({
        accessibleParkingPhoneNumber: ['Enter a valid phone number (10-20 digits, optional +44, spaces allowed)'],
        accessibleEntrancePhoneNumber: ['Enter a phone number for the accessible entrance'],
      })
    );
  });

  test('requires and validates lift support phone when lift is no', () => {
    const result = validate({
      accessibleParking: true,
      accessibleEntrance: true,
      lift: false,
      liftSupportPhoneNumber: 'abc',
      quietRoom: true,
      accessibleToiletDescription: 'Ground floor',
      hearingEnhancementEquipment: 'hearingLoop',
    });

    expect(result).toEqual(
      expect.objectContaining({
        liftSupportPhoneNumber: ['Enter a valid phone number (10-20 digits, optional +44, spaces allowed)'],
      })
    );

    const missingPhoneResult = validate({
      accessibleParking: true,
      accessibleEntrance: true,
      lift: false,
      liftSupportPhoneNumber: '',
      quietRoom: true,
      accessibleToiletDescription: 'Ground floor',
      hearingEnhancementEquipment: 'hearingLoop',
    });

    expect(missingPhoneResult).toEqual(
      expect.objectContaining({
        liftSupportPhoneNumber: ['Enter telephone number for organising support at court'],
      })
    );
  });

  test('returns undefined when model is valid', () => {
    const result = validate({
      accessibleParking: true,
      accessibleParkingPhoneNumber: '01234567890',
      accessibleEntrance: false,
      accessibleEntrancePhoneNumber: '01234567891',
      lift: true,
      liftDoorWidth: 100,
      liftDoorLimit: 500,
      quietRoom: true,
      accessibleToiletDescription: 'Ground floor and first floor',
      accessibleToiletDescriptionCy: 'Llawr gwaelod a llawr cyntaf',
      hearingEnhancementEquipment: 'infrared',
    });

    expect(result).toBeUndefined();
  });

  test('accepts Welsh toilet descriptions with Welsh diacritics', () => {
    const result = validate({
      accessibleParking: true,
      accessibleParkingPhoneNumber: '01234567890',
      accessibleEntrance: false,
      accessibleEntrancePhoneNumber: '01234567891',
      lift: true,
      liftDoorWidth: 100,
      liftDoorLimit: 500,
      quietRoom: true,
      accessibleToiletDescription: 'Ground floor and first floor',
      accessibleToiletDescriptionCy: 'Llawr gwaelod gyda ŵ ŷ â ê î ô û',
      hearingEnhancementEquipment: 'infrared',
    });

    expect(result).toBeUndefined();
  });

  test('rejects Welsh toilet descriptions with unsupported punctuation', () => {
    const result = validate({
      accessibleParking: true,
      accessibleParkingPhoneNumber: '01234567890',
      accessibleEntrance: false,
      accessibleEntrancePhoneNumber: '01234567891',
      lift: true,
      liftDoorWidth: 100,
      liftDoorLimit: 500,
      quietRoom: true,
      accessibleToiletDescription: 'Ground floor and first floor',
      accessibleToiletDescriptionCy: 'Llawr gwaelod!',
      hearingEnhancementEquipment: 'infrared',
    });

    expect(result).toEqual(
      expect.objectContaining({
        accessibleToiletDescriptionCy: [
          'Welsh translation must only include letters, numbers, spaces, apostrophes, commas, full stops, hyphens, ampersands, and brackets',
        ],
      })
    );
  });

  test('rejects English accessible toilet description longer than 250 characters', () => {
    const result = validate({
      accessibleParking: true,
      accessibleParkingPhoneNumber: '01234567890',
      accessibleEntrance: false,
      accessibleEntrancePhoneNumber: '01234567891',
      lift: true,
      liftDoorWidth: 100,
      liftDoorLimit: 500,
      quietRoom: true,
      accessibleToiletDescription: 'a'.repeat(251),
      accessibleToiletDescriptionCy: 'Disgrifiad Cymraeg dilys',
      hearingEnhancementEquipment: 'infrared',
    });

    expect(result).toEqual(
      expect.objectContaining({
        accessibleToiletDescription: [ACCESSIBLE_TOILET_DESCRIPTION_MAX_LENGTH_MESSAGE],
      })
    );
  });

  test('rejects Welsh accessible toilet description longer than 250 characters', () => {
    const result = validate({
      accessibleParking: true,
      accessibleParkingPhoneNumber: '01234567890',
      accessibleEntrance: false,
      accessibleEntrancePhoneNumber: '01234567891',
      lift: true,
      liftDoorWidth: 100,
      liftDoorLimit: 500,
      quietRoom: true,
      accessibleToiletDescription: 'Valid English description',
      accessibleToiletDescriptionCy: 'a'.repeat(251),
      hearingEnhancementEquipment: 'infrared',
    });

    expect(result).toEqual(
      expect.objectContaining({
        accessibleToiletDescriptionCy: [WELSH_ACCESSIBLE_TOILET_DESCRIPTION_MAX_LENGTH_MESSAGE],
      })
    );
  });

  test('accepts accessible toilet descriptions at exactly 250 characters', () => {
    const result = validate({
      accessibleParking: true,
      accessibleParkingPhoneNumber: '01234567890',
      accessibleEntrance: false,
      accessibleEntrancePhoneNumber: '01234567891',
      lift: true,
      liftDoorWidth: 100,
      liftDoorLimit: 500,
      quietRoom: true,
      accessibleToiletDescription: 'a'.repeat(250),
      accessibleToiletDescriptionCy: 'b'.repeat(250),
      hearingEnhancementEquipment: 'infrared',
    });

    expect(result).toBeUndefined();
  });
});
