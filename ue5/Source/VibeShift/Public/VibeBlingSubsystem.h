#pragma once
#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "VibeBlingSubsystem.generated.h"
UCLASS()
class VIBESHIFT_API UVibeBlingSubsystem : public UGameInstanceSubsystem
{
	GENERATED_BODY()
public:
	UFUNCTION(BlueprintCallable, Category="Vibe|Bling") TArray<FName> GetCueCatalog() const;
	UFUNCTION(BlueprintCallable, Category="Vibe|Bling") void PlayCue(FName CueName, FVector Location);
};
